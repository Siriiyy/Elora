
const express = require('express')
const Sleep = require('../models/Sleep')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false

  const parsed = new Date(`${date}T00:00:00Z`)

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  )
}

function validTime(time) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time || '')
}

function calculateDuration(bedtime, wakeTime) {
  const [bedHour, bedMinute] = bedtime.split(':').map(Number)
  const [wakeHour, wakeMinute] = wakeTime.split(':').map(Number)

  const bedMinutes = bedHour * 60 + bedMinute
  let wakeMinutes = wakeHour * 60 + wakeMinute

  // If wake time is earlier than bedtime,
  // the sleep continued into the next day.
  if (wakeMinutes <= bedMinutes) {
    wakeMinutes += 24 * 60
  }

  return wakeMinutes - bedMinutes
}

// ------------------------------------------
// 1. GET SLEEP RECORD FOR A DATE
// GET /api/sleep?date=YYYY-MM-DD
// ------------------------------------------

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { date } = req.query

    if (!validDate(date)) {
      return res.status(400).json({
        message: 'Please provide a valid date.'
      })
    }

    const sleep = await Sleep.findOne({
      userId: req.userId,
      date
    })

    return res.status(200).json({
      sleep: sleep || null
    })

  } catch (error) {
    console.error('Get sleep error:', error)

    return res.status(500).json({
      message: 'Unable to load sleep record.'
    })
  }
})

// ------------------------------------------
// 2. SAVE OR UPDATE SLEEP RECORD
// PUT /api/sleep
// ------------------------------------------

router.put('/', authMiddleware, async (req, res) => {
  try {
    const {
      date,
      bedtime,
      wakeTime,
      sleepGoalMinutes,
      notes
    } = req.body

    if (!validDate(date)) {
      return res.status(400).json({
        message: 'Please provide a valid date.'
      })
    }

    if (!validTime(bedtime) || !validTime(wakeTime)) {
      return res.status(400).json({
        message: 'Please enter valid bedtime and wake-up times.'
      })
    }

    const goal = Number(sleepGoalMinutes)

    if (
      !Number.isInteger(goal) ||
      goal < 1 ||
      goal > 1440
    ) {
      return res.status(400).json({
        message: 'Sleep goal must be between 1 and 1440 minutes.'
      })
    }

    const durationMinutes = calculateDuration(bedtime, wakeTime)

    if (durationMinutes > 1440) {
      return res.status(400).json({
        message: 'Sleep duration cannot exceed 24 hours.'
      })
    }

    const sleep = await Sleep.findOneAndUpdate(
      {
        userId: req.userId,
        date
      },
      {
        $set: {
          bedtime,
          wakeTime,
          durationMinutes,
          sleepGoalMinutes: goal,
          notes: String(notes || '').trim()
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
      message: 'Sleep record saved successfully!',
      sleep
    })

  } catch (error) {
    console.error('Save sleep error:', error)

    return res.status(400).json({
      message: error.message || 'Unable to save sleep record.'
    })
  }
})

// ------------------------------------------
// 3. WEEKLY / MONTHLY SLEEP HISTORY
// GET /api/sleep/summary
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

    const records = await Sleep.find({
      userId: req.userId,
      date: {
        $gte: startDate,
        $lte: endDate
      }
    }).sort({ date: 1 })

    const history = records.map(record => ({
      date: record.date,
      bedtime: record.bedtime,
      wakeTime: record.wakeTime,
      durationMinutes: record.durationMinutes,
      sleepGoalMinutes: record.sleepGoalMinutes,
      goalAchieved: record.durationMinutes >= record.sleepGoalMinutes
    }))

    const totalMinutes = records.reduce(
      (sum, record) => sum + record.durationMinutes,
      0
    )

    const averageMinutes = records.length
      ? Math.round(totalMinutes / records.length)
      : 0

    const goalsAchieved = records.filter(
      record => record.durationMinutes >= record.sleepGoalMinutes
    ).length

    return res.status(200).json({
      history,
      totals: {
        recordedNights: records.length,
        totalMinutes,
        averageMinutes,
        goalsAchieved
      }
    })

  } catch (error) {
    console.error('Sleep summary error:', error)

    return res.status(500).json({
      message: 'Unable to retrieve sleep history.'
    })
  }
})

module.exports = router
