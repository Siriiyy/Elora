import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import axios from 'axios'

import {
  LayoutDashboard,
  CalendarDays,
  Utensils,
  BookOpen,
  Activity,
  Moon,
  Sparkles,
  BarChart3,
  Settings,
  Droplets,
  Footprints,
  Bell,
  Plus,
  ArrowUpRight,
  Check,
  LogOut,
  UserRound,
  Undo2
} from 'lucide-react'

import './Dashboard.css'

interface Habit {
  id: number
  name: string
  detail: string
  done: boolean
  emoji: string
}

function getTodayKey() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getUserKey() {
  try {
    const user = JSON.parse(sessionStorage.getItem('eloraUser') || '{}')
    return user.email || user.name || 'guest'
  } catch {
    return 'guest'
  }
}

const defaultHabits: Habit[] = [
  {
    id: 1,
    name: 'Drink enough water',
    detail: 'Hydration is your glow-up fuel! 💧',
    done: false,
    emoji: '💧'
  },
  {
    id: 2,
    name: 'Personal care',
    detail: 'A little self-care goes a long way. ✨',
    done: false,
    emoji: '🧴'
  },
  {
    id: 3,
    name: 'Exercise',
    detail: 'Move your body, boost your mood! 🏃',
    done: false,
    emoji: '🏃'
  },
  {
    id: 4,
    name: 'Read something',
    detail: 'One page closer to a smarter you! 📚',
    done: true,
    emoji: '📚'
  }
]

function getWaterMessage(water: number) {
  if (water === 0) return 'Your water bottle misses you! 💧'
  if (water === 1) return 'A little sip, a lovely start!'
  if (water <= 3) return 'Great start! Keep sipping! ✨'
  if (water <= 5) return 'Hydration era unlocked! 💜'
  if (water <= 7) return 'Look at you, staying refreshed!'
  return 'Hydration superstar! Keep glowing! 🌟'
}

function getHabitProgressMessage(percentage: number) {
  if (percentage === 0) return 'Every little win starts with one step. 💜'
  if (percentage < 25) return 'A fresh start is still a start! ✨'
  if (percentage < 50) return "You're getting into your rhythm!"
  if (percentage < 75) return 'Look at you building good habits!'
  if (percentage < 100) return 'Almost there! Keep that momentum!'
  return 'All habits completed. Look at you go! 🎉'
}

function formatMinutes(minutes: number) {
  const safeMinutes = Math.max(0, Math.floor(Number(minutes) || 0))
  const hours = Math.floor(safeMinutes / 60)
  const mins = safeMinutes % 60

  if (hours === 0) return `${mins}m`
  if (mins === 0) return `${hours}h`

  return `${hours}h ${mins}m`
}

function getProgress(value: number, goal: number) {
  if (!goal || goal <= 0) return 0
  return Math.min(100, Math.round((value / goal) * 100))
}

function Dashboard() {
  const navigate = useNavigate()

  const storedUser = sessionStorage.getItem('eloraUser')
  let userName = 'there'

  try {
    if (storedUser) {
      const user = JSON.parse(storedUser)
      userName = user.name || 'there'
    }
  } catch {
    userName = 'there'
  }

  const userKey = getUserKey()
  const todayKey = getTodayKey()

  const [overviewDate, setOverviewDate] = useState(todayKey)
  const [studyMinutes, setStudyMinutes] = useState(0)
  const [studyGoalMinutes, setStudyGoalMinutes] = useState(120)
  const [stepCount, setStepCount] = useState(0)
  const [stepGoal, setStepGoal] = useState(8000)
  const [sleepMinutes, setSleepMinutes] = useState(0)
  const [sleepGoalMinutes, setSleepGoalMinutes] = useState(480)
  const [overviewLoading, setOverviewLoading] = useState(false)
  const [overviewError, setOverviewError] = useState('')

  const waterStorageKey = `eloraWater_${userKey}_${todayKey}`
  const habitsStorageKey = `eloraHabits_${userKey}_${overviewDate}`

  // LOGOUT
  const handleLogout = () => {
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('eloraUser')
    navigate('/auth', { replace: true })
  }

  // LOAD DAILY STATISTICS FROM BACKEND
  useEffect(() => {
    let active = true

    async function loadDailyOverview() {
      const token = sessionStorage.getItem('token')
      if (!token) return

      setOverviewLoading(true)
      setOverviewError('')

      const headers = {
        Authorization: `Bearer ${token}`
      }

      try {
        const [studyResult, activityResult, sleepResult] =
          await Promise.allSettled([
            axios.get('http://localhost:5000/api/study', {
              params: { date: overviewDate },
              headers
            }),
            axios.get('http://localhost:5000/api/activity', {
              params: { date: overviewDate },
              headers
            }),
            axios.get('http://localhost:5000/api/sleep', {
              params: { date: overviewDate },
              headers
            })
          ])

        if (!active) return

        // STUDY TIME
        if (studyResult.status === 'fulfilled') {
          const payload = studyResult.value.data
          const plan = payload.plan || payload.studyPlan || payload
          const tasks = Array.isArray(plan.tasks) ? plan.tasks : []

          const completedMinutes = tasks.reduce(
            (total: number, task: any) => {
              if (!task.completed) return total

              return total +
                Math.max(0, Number(task.durationMinutes) || 0)
            },
            0
          )

          setStudyMinutes(completedMinutes)
          setStudyGoalMinutes(
            Math.max(1, Number(plan.dailyTargetMinutes) || 120)
          )
        } else {
          console.error(
            'Overview study loading error:',
            studyResult.reason
          )
          setStudyMinutes(0)
          setStudyGoalMinutes(120)
        }

        // STEPS
        if (activityResult.status === 'fulfilled') {
          const payload = activityResult.value.data
          const activity = payload.activity || payload.dailyActivity || payload
          const entries = Array.isArray(activity.entries)
            ? activity.entries
            : []

          const totalSteps = entries.reduce(
            (total: number, entry: any) => {
              return total +
                Math.max(0, Number(entry.steps) || 0)
            },
            0
          )

          setStepCount(totalSteps)
          setStepGoal(
            Math.max(1, Number(activity.dailyStepGoal) || 8000)
          )
        } else {
          console.error(
            'Overview activity loading error:',
            activityResult.reason
          )
          setStepCount(0)
          setStepGoal(8000)
        }

        // SLEEP
        if (sleepResult.status === 'fulfilled') {
          const payload = sleepResult.value.data
          const sleep = payload.sleep || payload

          setSleepMinutes(
            Math.max(0, Number(sleep?.durationMinutes) || 0)
          )

          setSleepGoalMinutes(
            Math.max(1, Number(sleep?.sleepGoalMinutes) || 480)
          )
        } else {
          console.error(
            'Overview sleep loading error:',
            sleepResult.reason
          )
          setSleepMinutes(0)
          setSleepGoalMinutes(480)
        }

        if (
          studyResult.status === 'rejected' ||
          activityResult.status === 'rejected' ||
          sleepResult.status === 'rejected'
        ) {
          setOverviewError(
            'Some daily statistics could not be loaded. Check that the Study, Activity and Sleep APIs are running.'
          )
        }
      } catch (error) {
        console.error('Daily overview loading error:', error)

        if (active) {
          setOverviewError('Unable to load your daily statistics.')
        }
      } finally {
        if (active) setOverviewLoading(false)
      }
    }

    loadDailyOverview()

    return () => {
      active = false
    }
  }, [overviewDate])

  // WATER TRACKER
  const [water, setWater] = useState(() => {
    const saved = localStorage.getItem(waterStorageKey)

    if (saved !== null) {
      const parsed = Number(saved)

      return Number.isFinite(parsed) && parsed >= 0
        ? Math.floor(parsed)
        : 0
    }

    return 3
  })

  useEffect(() => {
    localStorage.setItem(waterStorageKey, String(water))
  }, [water, waterStorageKey])

  const addWater = () => {
    setWater(current => current + 1)
  }

  const undoWater = () => {
    setWater(current => Math.max(0, current - 1))
  }

  const waterMessage = getWaterMessage(water)

  // DAILY HABITS
  const [habits, setHabits] = useState<Habit[]>(() => {
    const saved = localStorage.getItem(habitsStorageKey)

    if (saved) {
      try {
        const parsed = JSON.parse(saved)

        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
        }
      } catch {
        // Use default habits if stored data is invalid.
      }
    }

    return defaultHabits
  })

  useEffect(() => {
    localStorage.setItem(habitsStorageKey, JSON.stringify(habits))
  }, [habits, habitsStorageKey])

  const toggleHabit = (id: number) => {
    setHabits(current =>
      current.map(habit =>
        habit.id === id
          ? { ...habit, done: !habit.done }
          : habit
      )
    )
  }

  const completedHabits = habits.filter(habit => habit.done).length

  const habitPercentage = habits.length
    ? Math.round((completedHabits / habits.length) * 100)
    : 0

  const habitProgressMessage =
    getHabitProgressMessage(habitPercentage)
      // DASHBOARD UI
  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <h1 className="logo">Elora</h1>

        <p className="menu-label">WORKSPACE</p>

        <nav className="navigation">

          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <LayoutDashboard /> Overview
          </NavLink>

          <NavLink
            to="/routine"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <CalendarDays /> My Routine
          </NavLink>

          <NavLink
            to="/nutrition"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Utensils /> Nutrition
          </NavLink>

          <NavLink
            to="/study"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <BookOpen /> Study Planner
          </NavLink>

          <NavLink
            to="/activity"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Activity /> Activity
          </NavLink>

          <NavLink
            to="/sleep"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Moon /> Sleep
          </NavLink>

          <NavLink
            to="/ai"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <Sparkles /> Elora AI
          </NavLink>

          <NavLink
            to="/analytics"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <BarChart3 /> Analytics
          </NavLink>

          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <UserRound /> My Profile
          </NavLink>

        </nav>

        {/* SETTINGS */}
        <div className="sidebar-bottom">
          <Settings size={18} />
          <span>Settings</span>
        </div>

        {/* LOGOUT */}
        <button
          onClick={handleLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px',
            marginTop: '12px',
            border: 'none',
            borderRadius: '10px',
            background: '#f7f5fc',
            color: '#8974e4',
            cursor: 'pointer',
            width: '100%',
            fontSize: '14px'
          }}
        >
          <LogOut size={18} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content" id="overview">

        {/* TOP BAR */}
        <header className="topbar">

          <div>
            <p className="date-label">YOUR PERSONAL DASHBOARD</p>

            <h2>
              Welcome, {userName} <span>✦</span>
            </h2>

            <p className="subtitle">
              A little progress every day adds up.
            </p>
          </div>

          <div className="topbar-actions">

            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
            </button>

            <NavLink to="/profile" className="avatar">
              {userName.charAt(0).toUpperCase()}
            </NavLink>

          </div>

        </header>

        {/* WELCOME BANNER */}
        <section className="welcome-banner">

          <div>
            <span className="banner-tag">YOUR PERSONAL SPACE</span>

            <h2>Make today count.</h2>

            <p>
              Track your habits, understand your patterns
              and build a better version of your everyday.
            </p>
          </div>

          <div className="banner-icon">
            <Sparkles size={48} />
          </div>

        </section>

        {/* DAILY OVERVIEW */}
        <section className="section-heading">

          <div>
            <h3>Daily overview</h3>
            <p>Here's a snapshot of your selected day.</p>
          </div>

          <input
            type="date"
            value={overviewDate}
            max={todayKey}
            onChange={event => setOverviewDate(event.target.value)}
            aria-label="Select overview date"
            style={{
              padding: '9px 12px',
              border: '1px solid #e7e1f0',
              borderRadius: '10px',
              background: '#fff',
              color: '#51496a',
              font: 'inherit',
              cursor: 'pointer'
            }}
          />

        </section>

        {overviewError && (
          <p
            style={{
              color: '#a15c65',
              fontSize: '12px',
              margin: '-12px 0 14px'
            }}
          >
            {overviewError}
          </p>
        )}

        {/* STATISTICS */}
        <section className="stats-grid">

          {/* WATER */}
          <div className="stat-card">

            <div className="stat-icon purple">
              <Droplets />
            </div>

            <p>Water intake</p>

            <h2>
              {water} <span>{water === 1 ? 'glass' : 'glasses'}</span>
            </h2>

            <p className="stat-message">{waterMessage}</p>

          </div>

          {/* STUDY */}
          <div className="stat-card">

            <div className="stat-icon blue">
              <BookOpen />
            </div>

            <p>Study time</p>

            <h2>
              {overviewLoading ? '...' : formatMinutes(studyMinutes)}
            </h2>

            <div className="progress-track">
              <div
                className="progress-fill blue-fill"
                style={{
                  width: `${getProgress(studyMinutes, studyGoalMinutes)}%`
                }}
              />
            </div>

            <p className="stat-message">
              {studyMinutes > 0
                ? `${getProgress(studyMinutes, studyGoalMinutes)}% of your daily study goal`
                : 'No completed study tasks yet'}
            </p>

          </div>

          {/* STEPS */}
          <div className="stat-card">

            <div className="stat-icon orange">
              <Footprints />
            </div>

            <p>Steps</p>

            <h2>
              {overviewLoading ? '...' : stepCount.toLocaleString('en-IN')}
            </h2>

            <div className="progress-track">
              <div
                className="progress-fill orange-fill"
                style={{
                  width: `${getProgress(stepCount, stepGoal)}%`
                }}
              />
            </div>

            <p className="stat-message">
              {stepCount > 0
                ? `${getProgress(stepCount, stepGoal)}% of your daily step goal`
                : 'No steps recorded yet'}
            </p>

          </div>

          {/* SLEEP */}
          <div className="stat-card">

            <div className="stat-icon green">
              <Moon />
            </div>

            <p>Sleep</p>

            <h2>
              {overviewLoading ? '...' : formatMinutes(sleepMinutes)}
            </h2>

            <div className="progress-track">
              <div
                className="progress-fill green-fill"
                style={{
                  width: `${getProgress(sleepMinutes, sleepGoalMinutes)}%`
                }}
              />
            </div>

            <p className="stat-message">
              {sleepMinutes > 0
                ? `${getProgress(sleepMinutes, sleepGoalMinutes)}% of your sleep goal`
                : 'No sleep record saved yet'}
            </p>

          </div>

        </section>

        {/* HABITS AND WATER */}
        <section className="bottom-grid">

          {/* DAILY HABITS */}
          <div className="panel" id="routine">

            <div className="panel-heading">

              <div>
                <h3>Daily habits</h3>

                <p>
                  {completedHabits} of {habits.length} habits completed
                </p>
              </div>

              <span className="text-button">
                {overviewDate === todayKey ? 'Today' : overviewDate}
              </span>

            </div>

            {habits.map(habit => (
              <div className="habit-row" key={habit.id}>

                <span className="habit-emoji">
                  {habit.emoji}
                </span>

                <div className="habit-info">
                  <strong>{habit.name}</strong>
                  <p>{habit.detail}</p>
                </div>

                <button
                  className={`habit-check ${habit.done ? 'checked' : ''}`}
                  onClick={() => toggleHabit(habit.id)}
                  aria-label={`Toggle ${habit.name}`}
                >
                  {habit.done && <Check size={15} />}
                </button>

              </div>
            ))}

            <div className="habit-motivation">

              <div className="habit-progress-track">
                <div
                  className="habit-progress-fill"
                  style={{ width: `${habitPercentage}%` }}
                />
              </div>

              <p>{habitProgressMessage}</p>

            </div>

          </div>

          {/* WATER TRACKER */}
          <div className="panel water-panel">

            <div className="panel-heading">

              <div>
                <h3>Water tracker</h3>
                <p>Keep yourself hydrated</p>
              </div>

              <Droplets className="water-heading-icon" />

            </div>

            <div className="water-count-section">

              <div className="water-count">
                {water}
                <span>{water === 1 ? 'glass' : 'glasses'}</span>
              </div>

              <div className="water-count-icon">
                <Droplets size={30} />
              </div>

            </div>

            <div className="water-message">
              <Sparkles size={16} />
              <span>{waterMessage}</span>
            </div>

            <div className="water-actions">

              <button
                className="add-water-button"
                onClick={addWater}
              >
                <Plus size={18} />
                Add a glass
              </button>

              <button
                className="undo-water-button"
                onClick={undoWater}
                disabled={water === 0}
                title="Undo last glass"
              >
                <Undo2 size={17} />
                Undo
              </button>

            </div>

          </div>

        </section>

        {/* AI SECTION */}
        <section className="ai-banner" id="ai">

          <div className="ai-icon">
            <Sparkles />
          </div>

          <div>
            <h3>Your AI companion</h3>

            <p>
              Elora AI will help you understand your habits
              and make personalised suggestions.
            </p>
          </div>

          <NavLink to="/ai" className="ai-button">
            Explore AI <ArrowUpRight size={17} />
          </NavLink>

        </section>

        {/* FOOTER */}
        <footer>
          Made for better days. <span>♥</span> Powered by Elora.
        </footer>

      </main>
    </div>
  )
}

export default Dashboard