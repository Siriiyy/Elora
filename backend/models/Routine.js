
const mongoose = require('mongoose')

const habitSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: ['Morning', 'Afternoon', 'Evening', 'Night'],
    default: 'Morning'
  },
  time: {
    type: String,
    default: ''
  },
  completed: {
    type: Boolean,
    default: false
  }
})

const routineSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String,
    required: true
  },
  wakeTime: {
    type: String,
    default: ''
  },
  bedtime: {
    type: String,
    default: ''
  },
  habits: [habitSchema]
}, { timestamps: true })

routineSchema.index({ userId: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('Routine', routineSchema)
