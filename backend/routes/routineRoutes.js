
const express = require('express')
const Routine = require('../models/Routine')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// Get a user's routine for a particular date
router.get('/', authMiddleware, async (req, res) => {
  try {
    const date = req.query.date || new Date().toLocaleDateString('en-CA')

    const routine = await Routine.findOne({
      userId: req.userId,
      date
    })

    res.json(routine || {
      date,
      wakeTime: '',
      bedtime: '',
      habits: []
    })
  } catch (error) {
    res.status(500).json({ message: 'Unable to load routine' })
  }
})

// Create or update a daily routine
router.put('/', authMiddleware, async (req, res) => {
  try {
    const { date, wakeTime, bedtime, habits } = req.body

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: 'Valid date is required' })
    }

    if (!Array.isArray(habits)) {
      return res.status(400).json({ message: 'Habits must be an array' })
    }

    const allowedCategories = [
      'Morning',
      'Afternoon',
      'Evening',
      'Night'
    ]

    const validHabits = habits.every(habit =>
      typeof habit.name === 'string' &&
      habit.name.trim().length > 0 &&
      allowedCategories.includes(habit.category) &&
      typeof habit.completed === 'boolean'
    )

    if (!validHabits) {
      return res.status(400).json({ message: 'Invalid habit details' })
    }

    const routine = await Routine.findOneAndUpdate(
      {
        userId: req.userId,
        date
      },
      {
        $set: {
          wakeTime: wakeTime || '',
          bedtime: bedtime || '',
          habits: habits.map(habit => ({
            name: habit.name.trim(),
            category: habit.category,
            time: habit.time || '',
            completed: habit.completed
          }))
        }
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    )

    res.json({
      message: 'Routine saved successfully! 💜',
      routine
    })
  } catch (error) {
    res.status(500).json({ message: 'Unable to save routine' })
  }
})

module.exports = router
