
const mongoose = require('mongoose')

const studyTaskSchema = new mongoose.Schema({
  subject: {
    type: String,
    required: true,
    trim: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  startTime: {
    type: String,
    default: ''
  },
  endTime: {
    type: String,
    default: ''
  },
  durationMinutes: {
    type: Number,
    default: 0,
    min: 0
  },
  completed: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    default: ''
  }
})

const studyPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: true
  },
  dailyTargetMinutes: {
    type: Number,
    default: 120,
    min: 0
  },
  tasks: {
    type: [studyTaskSchema],
    default: []
  }
}, {
  timestamps: true
})

studyPlanSchema.index(
  { userId: 1, date: 1 },
  { unique: true }
)

module.exports = mongoose.model('StudyPlan', studyPlanSchema)
