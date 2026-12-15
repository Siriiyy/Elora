
const express = require('express')
const User = require('../models/User')
const authMiddleware = require('../middleware/authMiddleware')

const router = express.Router()

// Get logged-in user's profile
router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password')

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    res.json(user)
  } catch (error) {
    res.status(500).json({ message: 'Unable to fetch profile' })
  }
})

// Update logged-in user's profile
router.put('/', authMiddleware, async (req, res) => {
  try {
    const { name, age, height, weight, goals } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' })
    }

    if (
      (age !== undefined && (age < 1 || age > 120)) ||
      (height !== undefined && (height < 30 || height > 300)) ||
      (weight !== undefined && (weight < 1 || weight > 500))
    ) {
      return res.status(400).json({ message: 'Please enter valid profile details' })
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        name: name.trim(),
        age,
        height,
        weight,
        goals: Array.isArray(goals) ? goals : []
      },
      { new: true, runValidators: true }
    ).select('-password')

    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    res.json({
      message: 'Profile updated successfully!',
      user
    })
  } catch (error) {
    res.status(500).json({ message: 'Unable to update profile' })
  }
})

module.exports = router
