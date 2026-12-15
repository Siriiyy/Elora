
const mongoose = require('mongoose')

const sleepSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  date: {
    type: String,
    required: true
  },

  bedtime: {
    type: String,
    required: true
  },

  wakeTime: {
    type: String,
    required: true
  },

  durationMinutes: {
    type: Number,
    required: true,
    min: 1
  },

  sleepGoalMinutes: {
    type: Number,
    default: 480,
    min: 1
  },

  notes: {
    type: String,
    default: ''
  }

}, { timestamps: true })

sleepSchema.index({ userId: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('Sleep', sleepSchema)
