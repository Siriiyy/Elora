
const express = require('express')
const Activity = require('../models/Activity')
const User = require('../models/User')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// ------------------------------------------
// ACTIVITY CALORIE ESTIMATION
// MET = Metabolic Equivalent of Task
// ------------------------------------------

const ACTIVITY_MET = {
  walking: 3.5,
  running: 8.3,
  cycling: 6.8,
  yoga: 2.5,
  gym: 5,
  dance: 5,
  sports: 6,
  other: 3
}

function calculateCalories(activityType, durationMinutes, weightKg) {
  const met = ACTIVITY_MET[String(activityType).toLowerCase()] || 3

  return Math.round(
    (met * 3.5 * weightKg * durationMinutes) / 200
  )
}

// ------------------------------------------
// DATE VALIDATION
// ------------------------------------------

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return false
  }

  const parsed = new Date(`${date}T00:00:00Z`)

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  )
}

// ------------------------------------------
// 1. GET DAILY ACTIVITY
// GET /api/activity?date=YYYY-MM-DD
// ------------------------------------------

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { date } = req.query

    if (!validDate(date)) {
      return res.status(400).json({
        message: 'Please provide a valid date.'
      })
    }

    const [activity, user] = await Promise.all([
      Activity.findOne({
        userId: req.userId,
        date
      }),
      User.findById(req.userId).select('weight')
    ])

    return res.status(200).json({
      activity: activity || {
        date,
        dailyStepGoal: 8000,
        entries: []
      },
      weightKg: Number(user?.weight) || 0
    })

  } catch (error) {
    console.error('Get activity error:', error)

    return res.status(500).json({
      message: 'Unable to load activity.',
      error: error.message
    })
  }
})

// ------------------------------------------
// 2. SAVE DAILY ACTIVITY
// PUT /api/activity
// ------------------------------------------

router.put('/', authMiddleware, async (req, res) => {
  try {
    const {
      date,
      dailyStepGoal,
      entries
    } = req.body

    if (!validDate(date)) {
      return res.status(400).json({
        message: 'Please provide a valid date.'
      })
    }

    const stepGoal = Number(dailyStepGoal)

    if (
      !Number.isInteger(stepGoal) ||
      stepGoal < 0 ||
      stepGoal > 100000
    ) {
      return res.status(400).json({
        message: 'Daily step goal must be between 0 and 100000.'
      })
    }

    if (!Array.isArray(entries)) {
      return res.status(400).json({
        message: 'Activity entries must be an array.'
      })
    }

    // Get the logged-in user's weight
    const user = await User.findById(req.userId).select('weight')
    const weightKg = Number(user?.weight) || 0

    // Weight is required to calculate exercise calories
    if (entries.length > 0 && weightKg <= 0) {
      return res.status(400).json({
        message: 'Please add your weight in My Profile before saving activities.'
      })
    }

    // Validate and calculate every activity
    const cleanEntries = entries.map((entry) => {
      const activityType = String(entry.activityType || '').trim()
      const title = String(entry.title || '').trim()

      const durationMinutes = Number(entry.durationMinutes)
      const steps = Number(entry.steps || 0)

      if (!activityType || !title) {
        throw new Error('Every activity needs a type and name.')
      }

      if (
        !Number.isFinite(durationMinutes) ||
        durationMinutes <= 0 ||
        durationMinutes > 1440
      ) {
        throw new Error('Activity duration must be between 1 and 1440 minutes.')
      }

      if (
        !Number.isInteger(steps) ||
        steps < 0 ||
        steps > 100000
      ) {
        throw new Error('Please provide a valid step count.')
      }

      // Calculate calories on the backend.
      // Ignore any calorie value sent by the frontend.
      const caloriesBurned = calculateCalories(
        activityType,
        durationMinutes,
        weightKg
      )

      return {
        activityType,
        title,
        durationMinutes,
        steps,
        caloriesBurned,
        notes: String(entry.notes || '')
      }
    })

    const activity = await Activity.findOneAndUpdate(
      {
        userId: req.userId,
        date
      },
      {
        $set: {
          dailyStepGoal: stepGoal,
          entries: cleanEntries
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    )

    return res.status(200).json({
      message: 'Activity saved successfully!',
      activity,
      weightKg
    })

  } catch (error) {
    console.error('Save activity error:', error)

    return res.status(400).json({
      message: error.message || 'Unable to save activity.'
    })
  }
})

// ------------------------------------------
// 3. WEEKLY / MONTHLY ACTIVITY SUMMARY
// GET /api/activity/summary
// ------------------------------------------

router.get('/summary', authMiddleware, async (req, res) => {
  try {
    const { startDate, endDate } = req.query

    if (!validDate(startDate) || !validDate(endDate)) {
      return res.status(400).json({
        message: 'Please provide valid start and end dates.'
      })
    }

    if (startDate > endDate) {
      return res.status(400).json({
        message: 'Start date cannot be after end date.'
      })
    }

    const activities = await Activity.find({
      userId: req.userId,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    }).sort({ date: 1 })

    const summary = activities.map((activity) => ({
      date: activity.date,
      stepGoal: activity.dailyStepGoal,

      totalSteps: activity.entries.reduce(
        (sum, entry) => sum + entry.steps,
        0
      ),

      totalMinutes: activity.entries.reduce(
        (sum, entry) => sum + entry.durationMinutes,
        0
      ),

      totalCalories: activity.entries.reduce(
        (sum, entry) => sum + entry.caloriesBurned,
        0
      ),

      totalActivities: activity.entries.length
    }))

    return res.status(200).json({
      summary,
      totals: {
        steps: summary.reduce(
          (sum, day) => sum + day.totalSteps,
          0
        ),
        minutes: summary.reduce(
          (sum, day) => sum + day.totalMinutes,
          0
        ),
        calories: summary.reduce(
          (sum, day) => sum + day.totalCalories,
          0
        )
      }
    })

  } catch (error) {
    console.error('Activity summary error:', error)

    return res.status(500).json({
      message: 'Unable to retrieve activity summary.',
      error: error.message
    })
  }
})

module.exports = router

