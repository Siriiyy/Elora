
const mongoose = require('mongoose')

const foodItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  quantity: {
    type: String,
    required: true
  },

  calories: {
    type: Number,
    required: true,
    min: 0
  },

  protein: {
    type: Number,
    required: true,
    min: 0
  },

  carbs: {
    type: Number,
    required: true,
    min: 0
  },

  fat: {
    type: Number,
    required: true,
    min: 0
  }
}, { _id: true })

const nutritionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  date: {
    type: String,
    required: true
  },

  mealType: {
    type: String,
    enum: ['Breakfast', 'Lunch', 'Snacks', 'Dinner'],
    required: true
  },

  food: {
    type: String,
    required: true
  },

  quantity: {
    type: String,
    required: true
  },

  items: {
    type: [foodItemSchema],
    required: true
  },

  calories: {
    type: Number,
    required: true,
    min: 0
  },

  protein: {
    type: Number,
    required: true,
    min: 0
  },

  carbs: {
    type: Number,
    required: true,
    min: 0
  },

  fat: {
    type: Number,
    required: true,
    min: 0
  },

  assumptions: {
    type: String,
    default: ''
  }

}, { timestamps: true })

nutritionSchema.index({ userId: 1, date: 1 })

module.exports = mongoose.model('Nutrition', nutritionSchema)
