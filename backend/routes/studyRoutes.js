
const express = require('express')
const StudyPlan = require('../models/StudyPlan')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// Validate date format
function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return false
  }

  const parsed = new Date(`${date}T00:00:00Z`)

  return !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
}

// Calculate duration using start and end times
function calculateDuration(startTime, endTime) {
  if (!startTime || !endTime) return 0

  const [startHour, startMinute] = startTime.split(':').map(Number)
  const [endHour, endMinute] = endTime.split(':').map(Number)

  if (
    !Number.isInteger(startHour) ||
    !Number.isInteger(startMinute) ||
    !Number.isInteger(endHour) ||
    !Number.isInteger(endMinute) ||
    startHour < 0 || startHour > 23 ||
    endHour < 0 || endHour > 23 ||
    startMinute < 0 || startMinute > 59 ||
    endMinute < 0 || endMinute > 59
  ) {
    return 0
  }

  let duration =
    (endHour * 60 + endMinute) -
    (startHour * 60 + startMinute)

  // Allow a session to continue past midnight
  if (duration < 0) duration += 24 * 60

  return duration
}

// ------------------------------------------
// 1. GET DAILY STUDY PLAN
// GET /api/study?date=YYYY-MM-DD
// ------------------------------------------

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { date } = req.query

    if (!validDate(date)) {
      return res.status(400).json({
        message: 'Please provide a valid study date.'
      })
    }

    const plan = await StudyPlan.findOne({
      userId: req.userId,
      date
    })

    return res.status(200).json({
      plan: plan || {
        date,
        dailyTargetMinutes: 120,
        tasks: []
      }
    })

  } catch (error) {
    console.error('Get study plan error:', error)

    return res.status(500).json({
      message: 'Unable to load study plan.',
      error: error.message
    })
  }
})

// ------------------------------------------
// 2. SAVE DAILY STUDY PLAN
// PUT /api/study
// ------------------------------------------

router.put('/', authMiddleware, async (req, res) => {
  try {
    const {
      date,
      dailyTargetMinutes,
      tasks
    } = req.body

    if (!validDate(date)) {
      return res.status(400).json({
        message: 'Please provide a valid study date.'
      })
    }

    if (
      !Number.isFinite(Number(dailyTargetMinutes)) ||
      Number(dailyTargetMinutes) < 0 ||
      Number(dailyTargetMinutes) > 1440
    ) {
      return res.status(400).json({
        message: 'Daily target must be between 0 and 1440 minutes.'
      })
    }

    if (!Array.isArray(tasks)) {
      return res.status(400).json({
        message: 'Tasks must be provided as an array.'
      })
    }

    const cleanTasks = tasks.map((task) => {
      const subject = String(task.subject || '').trim()
      const title = String(task.title || '').trim()
      const startTime = String(task.startTime || '')
      const endTime = String(task.endTime || '')

      if (!subject || !title) {
        throw new Error('Every task needs a subject and task title.')
      }

      const duration = Number(task.durationMinutes)

      if (
        !Number.isFinite(duration) ||
        duration < 0 ||
        duration > 1440
      ) {
        throw new Error('Invalid study duration.')
      }

      return {
        subject,
        title,
        startTime,
        endTime,
        durationMinutes:
          duration > 0
            ? duration
            : calculateDuration(startTime, endTime),
        completed: task.completed === true,
        notes: String(task.notes || '')
      }
    })

    const plan = await StudyPlan.findOneAndUpdate(
      {
        userId: req.userId,
        date
      },
      {
        $set: {
          dailyTargetMinutes: Number(dailyTargetMinutes),
          tasks: cleanTasks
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
      message: 'Study plan saved successfully!',
      plan
    })

  } catch (error) {
    console.error('Save study plan error:', error)

    return res.status(400).json({
      message: error.message || 'Unable to save study plan.'
    })
  }
})

// ------------------------------------------
// 3. GET WEEKLY / MONTHLY STUDY HISTORY
// GET /api/study/summary?startDate=...&endDate=...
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

    const plans = await StudyPlan.find({
      userId: req.userId,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    }).sort({ date: 1 })

    const summary = plans.map((plan) => {
      const totalMinutes = plan.tasks.reduce(
        (sum, task) => sum + task.durationMinutes,
        0
      )

      const completedMinutes = plan.tasks
        .filter((task) => task.completed)
        .reduce(
          (sum, task) => sum + task.durationMinutes,
          0
        )

      return {
        date: plan.date,
        dailyTargetMinutes: plan.dailyTargetMinutes,
        totalMinutes,
        completedMinutes,
        totalTasks: plan.tasks.length,
        completedTasks: plan.tasks.filter(
          (task) => task.completed
        ).length,
        subjects: plan.tasks.reduce((result, task) => {
          const subject = task.subject

          if (!result[subject]) {
            result[subject] = {
              totalMinutes: 0,
              completedMinutes: 0
            }
          }

          result[subject].totalMinutes += task.durationMinutes

          if (task.completed) {
            result[subject].completedMinutes += task.durationMinutes
          }

          return result
        }, {})
      }
    })

    return res.status(200).json({
      summary,
      totalStudyMinutes: summary.reduce(
        (sum, day) => sum + day.totalMinutes,
        0
      ),
      completedStudyMinutes: summary.reduce(
        (sum, day) => sum + day.completedMinutes,
        0
      )
    })

  } catch (error) {
    console.error('Study summary error:', error)

    return res.status(500).json({
      message: 'Unable to retrieve study summary.',
      error: error.message
    })
  }
})

module.exports = router
