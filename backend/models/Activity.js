
const mongoose = require('mongoose')

const activityEntrySchema = new mongoose.Schema({
  activityType: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  durationMinutes: {
    type: Number,
    default: 0,
    min: 0
  },
  steps: {
    type: Number,
    default: 0,
    min: 0
  },
  caloriesBurned: {
    type: Number,
    default: 0,
    min: 0
  },
  notes: {
    type: String,
    default: ''
  }
})

const activitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: true
  },
  dailyStepGoal: {
    type: Number,
    default: 8000,
    min: 0
  },
  entries: {
    type: [activityEntrySchema],
    default: []
  }
}, {
  timestamps: true
})

activitySchema.index(
  { userId: 1, date: 1 },
  { unique: true }
)

module.exports = mongoose.model('Activity', activitySchema)
