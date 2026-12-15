
const express = require('express')
const { GoogleGenAI } = require('@google/genai')

const authMiddleware = require('../middleware/authMiddleware')
const Nutrition = require('../models/Nutrition')

const router = express.Router()

// ==========================================
// GEMINI CONFIGURATION
// ==========================================

if (!process.env.GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY is missing from your .env file')
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
})

// Try the lower-cost model first.
// If it is unavailable or reaches its quota,
// try the second model.
const MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash'
]

// ==========================================
// HELPER: ERROR STATUS
// ==========================================

function getErrorStatus(error) {
  return Number(
    error?.status ||
    error?.code ||
    error?.response?.status ||
    error?.error?.code ||
    0
  )
}

// ==========================================
// HELPER: CALCULATE TOTALS
// ==========================================

function calculateTotals(items) {
  const totals = items.reduce(
    (total, item) => ({
      calories: total.calories + item.calories,
      protein: total.protein + item.protein,
      carbs: total.carbs + item.carbs,
      fat: total.fat + item.fat
    }),
    {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    }
  )

  return {
    calories: Number(totals.calories.toFixed(1)),
    protein: Number(totals.protein.toFixed(1)),
    carbs: Number(totals.carbs.toFixed(1)),
    fat: Number(totals.fat.toFixed(1))
  }
}

// ==========================================
// HELPER: GENERATE GEMINI RESPONSE
// ==========================================

async function generateAIResponse(prompt) {
  let lastError = null

  for (const model of MODELS) {
    try {
      console.log(`Trying Gemini model: ${model}`)

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          maxOutputTokens: 2048
        }
      })

      const responseText = response.text

      if (!responseText || !responseText.trim()) {
        throw new Error('Gemini returned an empty response.')
      }

      console.log(`Nutrition analysis successful using ${model}`)

      return responseText

    } catch (error) {
      lastError = error

      const status = getErrorStatus(error)

      console.error(`Gemini model ${model} failed:`, {
        status,
        message: error.message
      })

      // Try the next model for quota, temporary service,
      // unavailable-model and server errors.
      const canTryFallback = [
        404,
        408,
        429,
        500,
        502,
        503,
        504
      ].includes(status)

      if (canTryFallback) {
        console.log(`Trying the next Gemini model after ${model}...`)
        continue
      }

      // Authentication and invalid-request errors
      // should not be retried with another model.
      throw error
    }
  }

  throw lastError || new Error('All Gemini models are unavailable.')
}

// ==========================================
// HELPER: PARSE GEMINI JSON
// ==========================================

function parseAIResponse(text) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Gemini returned an empty response.')
  }

  const cleanedText = text
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim()

  const start = cleanedText.indexOf('{')
  const end = cleanedText.lastIndexOf('}')

  if (start === -1 || end === -1 || end < start) {
    throw new Error('Gemini returned an invalid JSON response.')
  }

  try {
    return JSON.parse(cleanedText.substring(start, end + 1))
  } catch {
    throw new Error('Unable to read Gemini nutrition results.')
  }
}

// ==========================================
// HELPER: VALIDATE AI FOOD ITEMS
// ==========================================

function validateFoodItems(rawItems) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('No food items were identified.')
  }

  if (rawItems.length > 50) {
    throw new Error('Too many food items in one analysis.')
  }

  return rawItems.map((item) => {
    const calories = Number(item.calories)
    const protein = Number(item.protein)
    const carbs = Number(item.carbs)
    const fat = Number(item.fat)

    if (
      !item.name ||
      !Number.isFinite(calories) ||
      !Number.isFinite(protein) ||
      !Number.isFinite(carbs) ||
      !Number.isFinite(fat) ||
      calories < 0 ||
      protein < 0 ||
      carbs < 0 ||
      fat < 0 ||
      calories > 100000 ||
      protein > 10000 ||
      carbs > 10000 ||
      fat > 10000
    ) {
      throw new Error('Gemini returned invalid nutrition values.')
    }

    return {
      name: String(item.name).trim(),
      quantity: String(item.quantity || 'Not specified'),
      calories: Number(calories.toFixed(1)),
      protein: Number(protein.toFixed(1)),
      carbs: Number(carbs.toFixed(1)),
      fat: Number(fat.toFixed(1))
    }
  })
}

// ==========================================
// 1. AI FOOD ANALYSIS
// POST /api/nutrition/analyze
// ==========================================

router.post('/analyze', authMiddleware, async (req, res) => {
  try {
    const {
      foodDetails,
      food,
      quantity,
      mealType
    } = req.body

    const description = foodDetails || food

    if (
      typeof description !== 'string' ||
      !description.trim()
    ) {
      return res.status(400).json({
        message: 'Please enter your food items and quantities.'
      })
    }

    if (description.length > 3000) {
      return res.status(400).json({
        message: 'Please keep your meal description under 3000 characters.'
      })
    }

    const prompt = `
You are Elora, a food nutrition estimation assistant.

Analyse the following meal and estimate its nutritional values.

MEAL TYPE:
${mealType || 'Not specified'}

FOOD DESCRIPTION:
${description.trim()}

${quantity ? `ADDITIONAL QUANTITY INFORMATION:\n${quantity}` : ''}

YOUR TASK:

1. Identify every food item mentioned.
2. Separate each food item into an individual entry.
3. Estimate the quantity of each item.
4. Estimate calories in kcal.
5. Estimate protein in grams.
6. Estimate carbohydrates in grams.
7. Estimate fat in grams.

IMPORTANT RULES:

- Include every food item mentioned.
- Do not invent additional food items.
- Do not omit ingredients explicitly mentioned.
- Do not assume that a food is fried unless specified or clearly implied.
- Consider common Indian food preparations where relevant.
- Use reasonable portion estimates when quantities are missing.
- For mixed dishes, estimate the complete dish as one item unless its components are separately specified.
- Use numbers for every nutrition value.
- Do not use null, strings or units inside numeric values.
- Do not provide medical advice.
- Clearly mention uncertain quantities and preparation assumptions.
- All nutrition values are estimates, not laboratory measurements.

RETURN VALID JSON ONLY:

{
  "food": "Short meal description",
  "quantity": "Overall estimated meal quantity",
  "items": [
    {
      "name": "Food name",
      "quantity": "Estimated quantity",
      "calories": 100,
      "protein": 5,
      "carbs": 20,
      "fat": 2
    }
  ],
  "assumptions": "Brief explanation of assumptions"
}
`

    // Generate response using primary or fallback model.
    const aiText = await generateAIResponse(prompt)

    // Parse the AI response.
    const result = parseAIResponse(aiText)

    // Validate each individual food item.
    const items = validateFoodItems(result.items)

    // Calculate totals from the individual items.
    const totals = calculateTotals(items)

    const nutrition = {
      food: String(result.food || description.trim()),
      quantity: String(result.quantity || ''),
      items,
      ...totals,
      assumptions: String(
        result.assumptions || 'Values are approximate estimates.'
      )
    }

    // IMPORTANT:
    // The frontend expects response.data.nutrition.
    return res.status(200).json({
      success: true,
      nutrition
    })

  } catch (error) {
    console.error('Nutrition analysis error:', error)

    const status = getErrorStatus(error)

    if ([401, 403].includes(status)) {
      return res.status(502).json({
        message: 'Gemini API authentication failed. Please check your API key.'
      })
    }

    if (status === 429) {
      return res.status(503).json({
        message: 'Both Gemini models are currently rate-limited or out of quota. Please try again later.'
      })
    }

    if ([500, 502, 503, 504].includes(status)) {
      return res.status(503).json({
        message: 'Gemini is temporarily unavailable. Please try again shortly.'
      })
    }

    if (status === 404) {
      return res.status(503).json({
        message: 'The configured Gemini models are unavailable for this API key.'
      })
    }

    return res.status(500).json({
      message: error.message || 'Unable to analyse your meal.'
    })
  }
})

// ==========================================
// 2. SAVE MEAL
// POST /api/nutrition/meals
// ==========================================

router.post('/meals', authMiddleware, async (req, res) => {
  try {
    const {
      date,
      mealType,
      food,
      quantity,
      items,
      assumptions
    } = req.body

    if (
      !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !mealType ||
      !food ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        message: 'Missing or invalid meal information.'
      })
    }

    const allowedMealTypes = [
      'Breakfast',
      'Lunch',
      'Snacks',
      'Dinner'
    ]

    if (!allowedMealTypes.includes(mealType)) {
      return res.status(400).json({
        message: 'Invalid meal type.'
      })
    }

    const cleanItems = validateFoodItems(items)

    // Never trust totals sent by the browser.
    // Recalculate them using the validated food items.
    const totals = calculateTotals(cleanItems)

    const meal = await Nutrition.create({
      userId: req.userId,
      date,
      mealType,
      food: String(food).trim(),
      quantity: String(quantity || ''),
      items: cleanItems,
      ...totals,
      assumptions: String(assumptions || '')
    })

    return res.status(201).json({
      success: true,
      message: 'Meal saved successfully!',
      meal
    })

  } catch (error) {
    console.error('Save meal error:', error)

    return res.status(500).json({
      message: error.message || 'Unable to save your meal.'
    })
  }
})

// ==========================================
// 3. GET SAVED MEALS
// GET /api/nutrition/meals?date=YYYY-MM-DD
// ==========================================

router.get('/meals', authMiddleware, async (req, res) => {
  try {
    const { date } = req.query

    if (
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return res.status(400).json({
        message: 'Please provide a valid date.'
      })
    }

    const meals = await Nutrition.find({
      userId: req.userId,
      date
    }).sort({ createdAt: 1 })

    const totals = calculateTotals(
      meals.map(meal => ({
        calories: Number(meal.calories) || 0,
        protein: Number(meal.protein) || 0,
        carbs: Number(meal.carbs) || 0,
        fat: Number(meal.fat) || 0
      }))
    )

    return res.status(200).json({
      success: true,
      meals,
      totals
    })

  } catch (error) {
    console.error('Get meals error:', error)

    return res.status(500).json({
      message: 'Unable to retrieve your saved meals.'
    })
  }
})

// ==========================================
// 4. DELETE MEAL
// DELETE /api/nutrition/meals/:id
// ==========================================

router.delete('/meals/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return res.status(400).json({
        message: 'Invalid meal ID.'
      })
    }

    // Only delete a meal belonging to the logged-in user.
    const meal = await Nutrition.findOneAndDelete({
      _id: id,
      userId: req.userId
    })

    if (!meal) {
      return res.status(404).json({
        message: 'Meal not found.'
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Meal deleted successfully!'
    })

  } catch (error) {
    console.error('Delete meal error:', error)

    return res.status(500).json({
      message: 'Unable to delete your meal.'
    })
  }
})

module.exports = router












