
const express = require('express')
const authMiddleware = require('../middleware/authMiddleware')

const Routine = require('../models/Routine')
const StudyPlan = require('../models/StudyPlan')
const Activity = require('../models/Activity')
const Sleep = require('../models/Sleep')

const router = express.Router()

// ------------------------------------------
// DATE HELPERS
// ------------------------------------------

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    return false
  }

  const parsed = new Date(`${date}T00:00:00Z`)

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  )
}

function getDateRange(period, selectedDate) {
  const end = new Date(`${selectedDate}T12:00:00`)
  const start = new Date(`${selectedDate}T12:00:00`)

  if (period === 'daily') {
    // One selected day
  } else if (period === 'weekly') {
    start.setDate(start.getDate() - 6)
  } else if (period === 'monthly') {
    start.setDate(1)
    end.setMonth(end.getMonth() + 1, 0)
  }

  return {
    startDate: formatDate(start),
    endDate: formatDate(end)
  }
}

function createEmptyDay(date) {
  return {
    date,
    studyMinutes: 0,
    completedTasks: 0,
    totalTasks: 0,
    steps: 0,
    activityMinutes: 0,
    caloriesBurned: 0,
    sleepMinutes: 0,
    sleepGoalMinutes: 480,
    completedHabits: 0,
    totalHabits: 0
  }
}

// ------------------------------------------
// GET ANALYTICS
// GET /api/analytics?period=weekly&date=YYYY-MM-DD
// ------------------------------------------

router.get('/', authMiddleware, async (req, res) => {
  try {
    const period = String(req.query.period || 'weekly').toLowerCase()
    const selectedDate = String(req.query.date || '')

    if (!['daily', 'weekly', 'monthly'].includes(period)) {
      return res.status(400).json({
        message: 'Period must be daily, weekly or monthly.'
      })
    }

    if (!isValidDate(selectedDate)) {
      return res.status(400).json({
        message: 'Please provide a valid date.'
      })
    }

    const { startDate, endDate } = getDateRange(
      period,
      selectedDate
    )

    const query = {
      userId: req.userId,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    }

    // Fetch only the logged-in user's records
    const [
      routines,
      studyPlans,
      activities,
      sleepRecords
    ] = await Promise.all([
      Routine.find(query).sort({ date: 1 }).lean(),
      StudyPlan.find(query).sort({ date: 1 }).lean(),
      Activity.find(query).sort({ date: 1 }).lean(),
      Sleep.find(query).sort({ date: 1 }).lean()
    ])

    // Create one analytics entry for every date in the range.
    const dailyData = []
    const current = new Date(`${startDate}T12:00:00`)
    const last = new Date(`${endDate}T12:00:00`)

    while (current <= last) {
      const date = formatDate(current)
      dailyData.push(createEmptyDay(date))
      current.setDate(current.getDate() + 1)
    }

    const dayMap = new Map(
      dailyData.map(day => [day.date, day])
    )

    // ------------------------------------------
    // ROUTINE ANALYTICS
    // ------------------------------------------

    routines.forEach(routine => {
      const day = dayMap.get(routine.date)
      if (!day) return

      const habits = routine.habits || []

      day.totalHabits += habits.length

      day.completedHabits += habits.filter(
        habit => habit.completed
      ).length
    })

    // ------------------------------------------
    // STUDY ANALYTICS
    // ------------------------------------------

    studyPlans.forEach(plan => {
      const day = dayMap.get(plan.date)
      if (!day) return

      const tasks = plan.tasks || []

      day.totalTasks += tasks.length

      day.completedTasks += tasks.filter(
        task => task.completed
      ).length

      day.studyMinutes += tasks.reduce(
        (sum, task) => sum + (
          task.completed
            ? Number(task.durationMinutes) || 0
            : 0
        ),
        0
      )
    })

    // ------------------------------------------
    // ACTIVITY ANALYTICS
    // ------------------------------------------

    activities.forEach(activity => {
      const day = dayMap.get(activity.date)
      if (!day) return

      const entries = activity.entries || []

      day.steps += entries.reduce(
        (sum, entry) => sum + (Number(entry.steps) || 0),
        0
      )

      day.activityMinutes += entries.reduce(
        (sum, entry) => sum + (Number(entry.durationMinutes) || 0),
        0
      )

      day.caloriesBurned += entries.reduce(
        (sum, entry) => sum + (Number(entry.caloriesBurned) || 0),
        0
      )
    })

    // ------------------------------------------
    // SLEEP ANALYTICS
    // ------------------------------------------

    sleepRecords.forEach(record => {
      const day = dayMap.get(record.date)
      if (!day) return

      day.sleepMinutes = Number(record.durationMinutes) || 0
      day.sleepGoalMinutes = Number(record.sleepGoalMinutes) || 480
    })

    // ------------------------------------------
    // OVERALL TOTALS
    // ------------------------------------------

    const totals = dailyData.reduce((total, day) => {
      total.studyMinutes += day.studyMinutes
      total.completedTasks += day.completedTasks
      total.totalTasks += day.totalTasks
      total.steps += day.steps
      total.activityMinutes += day.activityMinutes
      total.caloriesBurned += day.caloriesBurned
      total.sleepMinutes += day.sleepMinutes
      total.completedHabits += day.completedHabits
      total.totalHabits += day.totalHabits

      return total
    }, {
      studyMinutes: 0,
      completedTasks: 0,
      totalTasks: 0,
      steps: 0,
      activityMinutes: 0,
      caloriesBurned: 0,
      sleepMinutes: 0,
      completedHabits: 0,
      totalHabits: 0
    })

    const recordedSleepDays = dailyData.filter(
      day => day.sleepMinutes > 0
    ).length

    const sleepGoalsAchieved = dailyData.filter(
      day =>
        day.sleepMinutes > 0 &&
        day.sleepMinutes >= day.sleepGoalMinutes
    ).length

    const recordedActivityDays = dailyData.filter(
      day => day.activityMinutes > 0 || day.steps > 0
    ).length

    const recordedStudyDays = dailyData.filter(
      day => day.totalTasks > 0
    ).length

    const recordedRoutineDays = dailyData.filter(
      day => day.totalHabits > 0
    ).length

    const averages = {
      studyMinutesPerRecordedDay: recordedStudyDays
        ? Math.round(totals.studyMinutes / recordedStudyDays)
        : 0,

      sleepMinutesPerRecordedNight: recordedSleepDays
        ? Math.round(totals.sleepMinutes / recordedSleepDays)
        : 0,

      stepsPerRecordedActivityDay: recordedActivityDays
        ? Math.round(totals.steps / recordedActivityDays)
        : 0
    }

    const completion = {
      studyPercentage: totals.totalTasks
        ? Math.round(
            (totals.completedTasks / totals.totalTasks) * 100
          )
        : 0,

      habitPercentage: totals.totalHabits
        ? Math.round(
            (totals.completedHabits / totals.totalHabits) * 100
          )
        : 0,

      sleepGoalPercentage: recordedSleepDays
        ? Math.round(
            (sleepGoalsAchieved / recordedSleepDays) * 100
          )
        : 0
    }

    return res.status(200).json({
      period,
      startDate,
      endDate,
      totals,
      averages,
      completion,
      recordedDays: {
        study: recordedStudyDays,
        activity: recordedActivityDays,
        sleep: recordedSleepDays,
        routine: recordedRoutineDays
      },
      sleepGoalsAchieved,
      dailyData
    })

  } catch (error) {
    console.error('Analytics error:', error)

    return res.status(500).json({
      message: 'Unable to generate analytics.',
      error: error.message
    })
  }
})

module.exports = router
