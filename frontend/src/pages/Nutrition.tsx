
import { useState, useEffect } from 'react'
import type { CSSProperties } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Flame,
  Utensils,
  Sparkles,
  Plus,
  Trash2,
  Loader2,
  CheckCircle,
  Beef,
  Wheat,
  Droplets
} from 'lucide-react'

type MealType = 'Breakfast' | 'Lunch' | 'Snacks' | 'Dinner'

interface FoodItem {
  name: string
  quantity: string
  calories: number
  protein: number
  carbs: number
  fat: number
}

interface NutritionData {
  food: string
  quantity: string
  items: FoodItem[]
  calories: number
  protein: number
  carbs: number
  fat: number
  assumptions: string
}

interface Meal extends NutritionData {
  _id: string
  date: string
  mealType: MealType
}

const API = 'http://localhost:5000/api/nutrition'

// Get today's local date
function getTodayDate() {
  const today = new Date()

  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function Nutrition() {
  const [mealType, setMealType] = useState<MealType>('Breakfast')
  const [foodDetails, setFoodDetails] = useState('')

  const [analysis, setAnalysis] = useState<NutritionData | null>(null)
  const [meals, setMeals] = useState<Meal[]>([])

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loadingMeals, setLoadingMeals] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedDate] = useState(getTodayDate)

  const token = sessionStorage.getItem('token')

  // Calculate daily nutrition from MongoDB meals
  const totalCalories = meals.reduce(
    (sum, meal) => sum + meal.calories, 0
  )

  const totalProtein = meals.reduce(
    (sum, meal) => sum + meal.protein, 0
  )

  const totalCarbs = meals.reduce(
    (sum, meal) => sum + meal.carbs, 0
  )

  const totalFat = meals.reduce(
    (sum, meal) => sum + meal.fat, 0
  )

  // Load meals from MongoDB
  useEffect(() => {
    const fetchMeals = async () => {
      if (!token) {
        setError('Please log in again to access your food diary.')
        setLoadingMeals(false)
        return
      }

      try {
        setLoadingMeals(true)

        const response = await axios.get(
          `${API}/meals`,
          {
            params: {
              date: selectedDate
            },
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        )

        setMeals(response.data.meals || [])

      } catch (err: any) {
        console.error('Fetch meals error:', err)

        setError(
          err.response?.data?.message ||
          'Unable to load your food diary.'
        )

      } finally {
        setLoadingMeals(false)
      }
    }

    fetchMeals()
  }, [token, selectedDate])

  // Analyse food using Gemini AI
  const analyzeFood = async () => {
    if (!foodDetails.trim()) {
      setError('Please enter your food items and quantities.')
      return
    }

    if (!token) {
      setError('Please log in again.')
      return
    }

    try {
      setLoading(true)
      setError('')
      setSuccess('')
      setAnalysis(null)

      const response = await axios.post(
        `${API}/analyze`,
        {
          foodDetails: foodDetails.trim(),
          mealType
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setAnalysis(response.data.nutrition)

    } catch (err: any) {
      console.error('Food analysis error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to analyse food. Please try again.'
      )

    } finally {
      setLoading(false)
    }
  }

  // Save analysed meal permanently in MongoDB
  const saveMeal = async () => {
    if (!analysis) return

    if (!token) {
      setError('Please log in again.')
      return
    }

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const response = await axios.post(
        `${API}/meals`,
        {
          date: selectedDate,
          mealType,
          food: analysis.food,
          quantity: analysis.quantity,
          items: analysis.items,
          calories: analysis.calories,
          protein: analysis.protein,
          carbs: analysis.carbs,
          fat: analysis.fat,
          assumptions: analysis.assumptions
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      // Use the saved MongoDB record
      setMeals(current => [
        ...current,
        response.data.meal
      ])

      setAnalysis(null)
      setFoodDetails('')

      setSuccess('Meal saved successfully! 💜')

    } catch (err: any) {
      console.error('Save meal error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to save your meal. Please try again.'
      )

    } finally {
      setSaving(false)
    }
  }

  // Delete meal permanently from MongoDB
  const deleteMeal = async (id: string) => {
    if (!token) {
      setError('Please log in again.')
      return
    }

    try {
      setDeletingId(id)
      setError('')
      setSuccess('')

      await axios.delete(
        `${API}/meals/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setMeals(current =>
        current.filter(meal => meal._id !== id)
      )

      setSuccess('Meal deleted successfully!')

    } catch (err: any) {
      console.error('Delete meal error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to delete meal.'
      )

    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <Link to="/" style={styles.back}>
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* HEADER */}
        <header style={styles.header}>
          <div style={styles.headerIcon}>
            <Utensils size={30} />
          </div>

          <h1>Nutrition Tracker</h1>

          <p>
            Understand your food and nourish your body with Elora AI.
          </p>
        </header>

        {/* DAILY CALORIES */}
        <section style={styles.calorieCard}>
          <Flame size={28} color="#e89a50" />

          <p style={styles.cardLabel}>
            Today's calorie intake
          </p>

          <h2 style={styles.calorieNumber}>
            {totalCalories.toFixed(0)} kcal
          </h2>

          <p style={styles.muted}>
            Total calories from your saved meals
          </p>
        </section>

        {/* MACRONUTRIENTS */}
        <section style={styles.macroGrid}>
          <div style={styles.macroCard}>
            <Beef color="#d98c91" />
            <p>Protein</p>
            <h2>{totalProtein.toFixed(1)} g</h2>
          </div>

          <div style={styles.macroCard}>
            <Wheat color="#d8a34f" />
            <p>Carbs</p>
            <h2>{totalCarbs.toFixed(1)} g</h2>
          </div>

          <div style={styles.macroCard}>
            <Droplets color="#6da8d5" />
            <p>Fats</p>
            <h2>{totalFat.toFixed(1)} g</h2>
          </div>
        </section>

        {/* ADD MEAL */}
        <section style={styles.card}>
          <div style={styles.sectionHeading}>
            <Utensils color="#8974e4" />
            <h2>Add a meal</h2>
          </div>

          <label style={styles.label}>
            Meal type
          </label>

          <select
            value={mealType}
            onChange={e => {
              setMealType(e.target.value as MealType)
              setAnalysis(null)
              setError('')
            }}
            style={styles.input}
          >
            <option value="Breakfast">Breakfast</option>
            <option value="Lunch">Lunch</option>
            <option value="Snacks">Snacks</option>
            <option value="Dinner">Dinner</option>
          </select>

          {/* MULTIPLE FOOD INPUT */}
          <label style={styles.label}>
            Food items and quantities
          </label>

          <textarea
            value={foodDetails}
            onChange={e => {
              setFoodDetails(e.target.value)
              setAnalysis(null)
              setError('')
              setSuccess('')
            }}
            placeholder={`Enter your complete meal here...

Examples:

100g rice, 150g dal, 50g curd

3 pooris with 200g chickpeas curry

50g oats, 200ml milk, 1 banana

150g chicken, 100g vegetables, 200g potatoes`}
            rows={6}
            style={styles.textarea}
          />

          <p style={styles.hint}>
            Enter any food items from any cuisine, along with
            their quantities. You can enter multiple foods
            together. Elora AI will estimate their nutrition.
          </p>

          <button
            type="button"
            onClick={analyzeFood}
            disabled={loading || saving || !foodDetails.trim()}
            style={{
              ...styles.aiButton,
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading
              ? <Loader2 size={19} />
              : <Sparkles size={19} />}

            {loading
              ? 'Gemini is analysing your meal...'
              : 'Analyse Food with AI'}
          </button>

          {error && (
            <p style={styles.error}>{error}</p>
          )}

          {success && (
            <p style={styles.success}>
              <CheckCircle size={16} />
              {success}
            </p>
          )}
        </section>

        {/* AI ANALYSIS RESULTS */}
        {analysis && (
          <section style={styles.resultCard}>

            <div style={styles.resultHeading}>
              <Sparkles color="#8974e4" size={23} />

              <div>
                <h2>AI Nutrition Analysis</h2>
                <p>Estimated by Gemini AI</p>
              </div>
            </div>

            <h3 style={styles.foodTitle}>
              {analysis.food}
            </h3>

            <p style={styles.muted}>
              {analysis.quantity}
            </p>

            <h3 style={styles.subHeading}>
              Total Nutrition
            </h3>

            <div style={styles.calorieResult}>
              <Flame color="#e89a50" size={24} />

              <div>
                <span>Estimated calories</span>
                <strong>{analysis.calories} kcal</strong>
              </div>
            </div>

            <div style={styles.resultGrid}>
              <div style={styles.resultItem}>
                <span>Protein</span>
                <strong>{analysis.protein} g</strong>
              </div>

              <div style={styles.resultItem}>
                <span>Carbohydrates</span>
                <strong>{analysis.carbs} g</strong>
              </div>

              <div style={styles.resultItem}>
                <span>Fat</span>
                <strong>{analysis.fat} g</strong>
              </div>
            </div>

            {/* INDIVIDUAL FOOD BREAKDOWN */}
            <h3 style={styles.subHeading}>
              Individual Food Breakdown
            </h3>

            <div style={styles.tableWrapper}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.tableHeader}>Food</th>
                    <th style={styles.tableHeader}>Quantity</th>
                    <th style={styles.tableHeader}>Calories</th>
                    <th style={styles.tableHeader}>Protein</th>
                    <th style={styles.tableHeader}>Carbs</th>
                    <th style={styles.tableHeader}>Fat</th>
                  </tr>
                </thead>

                <tbody>
                  {analysis.items.map((item, index) => (
                    <tr key={`${item.name}-${index}`}>
                      <td style={styles.tableCell}>
                        {item.name}
                      </td>

                      <td style={styles.tableCell}>
                        {item.quantity}
                      </td>

                      <td style={styles.tableCell}>
                        {item.calories}
                      </td>

                      <td style={styles.tableCell}>
                        {item.protein} g
                      </td>

                      <td style={styles.tableCell}>
                        {item.carbs} g
                      </td>

                      <td style={styles.tableCell}>
                        {item.fat} g
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={styles.assumption}>
              <strong>AI estimation notes</strong>
              <p>{analysis.assumptions}</p>
            </div>

            <p style={styles.disclaimer}>
              These are approximate nutritional estimates.
              Actual values may vary depending on ingredients
              and preparation.
            </p>

            <button
              type="button"
              onClick={saveMeal}
              disabled={saving}
              style={{
                ...styles.saveButton,
                opacity: saving ? 0.7 : 1
              }}
            >
              {saving
                ? <Loader2 size={18} />
                : <Plus size={18} />}

              {saving
                ? 'Saving meal...'
                : 'Save Meal to Diary'}
            </button>

          </section>
        )}

        {/* FOOD DIARY */}
        <section style={styles.card}>
          <div style={styles.sectionHeading}>
            <Utensils color="#8974e4" />
            <h2>Today's food diary</h2>
          </div>

          {loadingMeals ? (
            <div style={styles.empty}>
              <Loader2 size={28} />
              <p>Loading your saved meals...</p>
            </div>
          ) : meals.length === 0 ? (
            <div style={styles.empty}>
              <Utensils size={35} />
              <p>No meals recorded yet.</p>
              <span>
                Analyse your first meal with Elora AI!
              </span>
            </div>
          ) : (
            meals.map(meal => (
              <div key={meal._id} style={styles.mealRow}>
                <div style={styles.mealInfo}>
                  <strong>{meal.food}</strong>

                  <span>
                    {meal.mealType} · {meal.quantity}
                  </span>

                  <span>
                    P: {meal.protein}g · C: {meal.carbs}g · F: {meal.fat}g
                  </span>
                </div>

                <div style={styles.mealActions}>
                  <strong>{meal.calories} kcal</strong>

                  <button
                    type="button"
                    onClick={() => deleteMeal(meal._id)}
                    disabled={deletingId === meal._id}
                    style={styles.deleteButton}
                    aria-label="Delete meal"
                  >
                    {deletingId === meal._id
                      ? <Loader2 size={17} />
                      : <Trash2 size={17} />}
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

      </div>
    </div>
  )
}


// PAGE STYLES
const styles: Record<string, CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: '#f7f5fc',
    padding: '30px 20px',
    fontFamily: 'Arial, sans-serif'
  },

  container: {
    maxWidth: '850px',
    margin: '0 auto'
  },

  back: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#8974e4',
    textDecoration: 'none',
    marginBottom: '25px'
  },

  header: {
    textAlign: 'center',
    marginBottom: '30px'
  },

  headerIcon: {
    display: 'inline-flex',
    padding: '15px',
    borderRadius: '50%',
    background: '#ebe6fc',
    color: '#8974e4'
  },

  card: {
    background: 'white',
    padding: '25px',
    borderRadius: '17px',
    marginBottom: '20px',
    boxShadow: '0 5px 25px rgba(80,60,130,0.05)'
  },

  calorieCard: {
    background: 'white',
    padding: '27px',
    borderRadius: '17px',
    marginBottom: '20px'
  },

  cardLabel: {
    fontWeight: 600,
    marginBottom: '8px'
  },

  calorieNumber: {
    color: '#8974e4',
    fontSize: '34px',
    margin: '8px 0'
  },

  muted: {
    color: '#9991a4',
    fontSize: '13px'
  },

  macroGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px',
    marginBottom: '20px'
  },

  macroCard: {
    background: 'white',
    padding: '20px',
    borderRadius: '14px'
  },

  sectionHeading: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '22px'
  },

  label: {
    display: 'block',
    marginBottom: '8px',
    color: '#57516a',
    fontSize: '14px',
    fontWeight: 600
  },

  input: {
    width: '100%',
    padding: '13px',
    border: '1px solid #e5e2ef',
    borderRadius: '9px',
    boxSizing: 'border-box',
    marginBottom: '20px',
    background: 'white',
    color: '#39334c'
  },

  textarea: {
    display: 'block',
    width: '100%',
    minHeight: '150px',
    padding: '14px',
    border: '1px solid #e5e2ef',
    borderRadius: '9px',
    boxSizing: 'border-box',
    marginBottom: '10px',
    background: 'white',
    color: '#39334c',
    fontFamily: 'Arial, sans-serif',
    fontSize: '14px',
    lineHeight: 1.6,
    resize: 'vertical',
    outlineColor: '#8974e4'
  },

  hint: {
    color: '#9991a4',
    fontSize: '12px',
    lineHeight: 1.6,
    marginBottom: '20px'
  },

  aiButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    width: '100%',
    padding: '15px',
    border: 'none',
    borderRadius: '9px',
    background: '#8974e4',
    color: 'white',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: 600
  },

  resultCard: {
    background: 'white',
    padding: '25px',
    borderRadius: '17px',
    marginBottom: '20px',
    border: '1px solid #e6defb'
  },

  resultHeading: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px'
  },

  foodTitle: {
    marginBottom: '5px',
    marginTop: '25px'
  },

  subHeading: {
    marginTop: '25px',
    marginBottom: '15px',
    fontSize: '17px'
  },

  calorieResult: {
    display: 'flex',
    alignItems: 'center',
    gap: '13px',
    background: '#fff8ef',
    padding: '18px',
    borderRadius: '12px',
    marginTop: '20px'
  },

  resultGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '12px',
    marginTop: '15px'
  },

  resultItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    padding: '15px',
    background: '#f7f5fc',
    borderRadius: '10px'
  },

  tableWrapper: {
    width: '100%',
    overflowX: 'auto'
  },

  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px',
    minWidth: '550px'
  },

  tableHeader: {
    padding: '12px 9px',
    textAlign: 'left',
    background: '#f7f5fc',
    borderBottom: '1px solid #e5e2ef',
    whiteSpace: 'nowrap'
  },

  tableCell: {
    padding: '13px 9px',
    textAlign: 'left',
    borderBottom: '1px solid #f0edf5'
  },

  assumption: {
    background: '#f7f5fc',
    padding: '15px',
    borderRadius: '10px',
    marginTop: '20px',
    fontSize: '13px',
    lineHeight: 1.6
  },

  disclaimer: {
    fontSize: '12px',
    color: '#9991a4',
    lineHeight: 1.5,
    marginTop: '15px'
  },

  saveButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '9px',
    width: '100%',
    padding: '15px',
    border: 'none',
    borderRadius: '9px',
    background: '#6eaf91',
    color: 'white',
    cursor: 'pointer',
    marginTop: '18px',
    fontSize: '15px',
    fontWeight: 600
  },

  empty: {
    textAlign: 'center',
    padding: '30px',
    color: '#9991a4'
  },

  mealRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '15px',
    padding: '17px 0',
    borderBottom: '1px solid #f0edf5'
  },

  mealInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    fontSize: '14px',
    overflowWrap: 'anywhere'
  },

  mealActions: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '8px'
  },

  deleteButton: {
    border: 'none',
    background: 'transparent',
    color: '#c47b87',
    cursor: 'pointer'
  },

  error: {
    color: '#d44d5c',
    background: '#fff0f1',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px'
  },

  success: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#27865a',
    background: '#edfaf2',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '13px'
  }
}

export default Nutrition




