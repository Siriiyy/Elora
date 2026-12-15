const routineRoutes = require('./routes/routineRoutes')
const express = require('express')
const cors = require('cors')
require('dotenv').config()

const connectDB = require('./config/db')
const authRoutes = require('./routes/authRoutes')
const profileRoutes = require('./routes/profileRoutes')
const nutritionRoutes = require('./routes/nutritionRoutes')
const studyRoutes = require('./routes/studyRoutes')
const activityRoutes = require('./routes/activityRoutes')
const sleepRoutes = require('./routes/sleepRoutes')
const aiRoutes = require('./routes/aiRoutes')
const analyticsRoutes = require('./routes/analyticsRoutes')

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ message: 'Welcome to Elora API! 💜' })
})

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/routine', routineRoutes)
app.use('/api/nutrition', nutritionRoutes)
app.use('/api/study', studyRoutes)
app.use('/api/activity', activityRoutes)
app.use('/api/sleep', sleepRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/analytics', analyticsRoutes)

const PORT = process.env.PORT || 5000

const startServer = async () => {
  await connectDB()

  app.listen(PORT, () => {
    console.log(`Elora server running on port ${PORT}`)
  })
}

startServer()



