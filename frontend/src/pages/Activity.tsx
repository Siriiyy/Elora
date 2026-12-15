
import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import axios from 'axios'
import {
  Activity as ActivityIcon,
  Footprints,
  Flame,
  Clock,
  Plus,
  Trash2,
  Save,
  Target,
  TrendingUp,
  CalendarDays,
  AlertCircle
} from 'lucide-react'

interface ActivityEntry {
  _id?: string
  activityType: string
  title: string
  durationMinutes: number
  steps: number
  caloriesBurned: number
  notes: string
}

interface ActivityData {
  date: string
  dailyStepGoal: number
  entries: ActivityEntry[]
}

interface SummaryDay {
  date: string
  stepGoal: number
  totalSteps: number
  totalMinutes: number
  totalCalories: number
  totalActivities: number
}

const API = 'http://localhost:5000/api/activity'

// MET values used for approximate calorie estimation
const ACTIVITY_MET: Record<string, number> = {
  Walking: 3.5,
  Running: 8.3,
  Cycling: 6.8,
  Yoga: 2.5,
  Gym: 5,
  Dance: 5,
  Sports: 6,
  Other: 3
}

function getToday() {
  const date = new Date()
  const offset = date.getTimezoneOffset()

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

function shiftDate(date: string, days: number) {
  const result = new Date(`${date}T12:00:00`)
  result.setDate(result.getDate() + days)

  const year = result.getFullYear()
  const month = String(result.getMonth() + 1).padStart(2, '0')
  const day = String(result.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getMonthStart(date: string) {
  return `${date.slice(0, 7)}-01`
}

function getMonthEnd(date: string) {
  const [year, month] = date.split('-').map(Number)
  const lastDay = new Date(year, month, 0).getDate()

  return `${year}-${String(month).padStart(2, '0')}-${lastDay}`
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60

  if (hours === 0) return `${mins} min`
  if (mins === 0) return `${hours} hr`

  return `${hours} hr ${mins} min`
}

// Estimate calories using activity type, duration and body weight
function calculateCalories(
  activityType: string,
  duration: number,
  weight: number
) {
  if (!weight || !duration) return 0

  const met = ACTIVITY_MET[activityType] || 3

  return Math.round(
    (met * 3.5 * weight * duration) / 200
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f8f7fc',
    padding: '32px',
    color: '#29253a',
    fontFamily: 'Inter, sans-serif'
  } as CSSProperties,

  card: {
    background: '#fff',
    border: '1px solid #eeeaf5',
    borderRadius: '16px',
    padding: '22px',
    boxShadow: '0 4px 15px rgba(50,30,80,0.035)'
  } as CSSProperties,

  input: {
    width: '100%',
    padding: '11px 12px',
    border: '1px solid #e5e0ed',
    borderRadius: '9px',
    outline: 'none',
    fontSize: '14px',
    boxSizing: 'border-box',
    background: '#fff',
    color: '#29253a'
  } as CSSProperties,

  label: {
    display: 'block',
    fontSize: '13px',
    fontWeight: 600,
    marginBottom: '7px',
    color: '#655e75'
  } as CSSProperties,

  button: {
    background: '#8061c9',
    color: '#fff',
    border: 'none',
    borderRadius: '9px',
    padding: '11px 18px',
    fontWeight: 600,
    cursor: 'pointer'
  } as CSSProperties
}

function Activity() {
  const [date, setDate] = useState(getToday())
  const [stepGoal, setStepGoal] = useState(8000)
  const [entries, setEntries] = useState<ActivityEntry[]>([])
  const [summary, setSummary] = useState<SummaryDay[]>([])

  const [weightKg, setWeightKg] = useState(0)

  const [activityType, setActivityType] = useState('Walking')
  const [title, setTitle] = useState('')
  const [duration, setDuration] = useState('')
  const [steps, setSteps] = useState('0')
  const [notes, setNotes] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const token = sessionStorage.getItem('token')

  const headers = {
    Authorization: `Bearer ${token}`
  }

  // ------------------------------------------
  // LOAD DAILY ACTIVITY AND MONTHLY SUMMARY
  // ------------------------------------------

  useEffect(() => {
    let active = true

    async function loadActivity() {
      setLoading(true)
      setError('')
      setMessage('')

      try {
        if (!token) {
          throw new Error('Please log in again.')
        }

        const [activityResponse, summaryResponse] = await Promise.all([
          axios.get(`${API}?date=${date}`, { headers }),

          axios.get(`${API}/summary`, {
            params: {
              startDate: getMonthStart(date),
              endDate: getMonthEnd(date)
            },
            headers
          })
        ])

        if (!active) return

        const activity = activityResponse.data.activity

        setStepGoal(activity.dailyStepGoal ?? 8000)
        setEntries(activity.entries ?? [])
        setWeightKg(Number(activityResponse.data.weightKg) || 0)
        setSummary(summaryResponse.data.summary ?? [])

      } catch (err: any) {
        if (!active) return

        console.error('Activity loading error:', err)

        setError(
          err.response?.data?.message ||
          err.message ||
          'Unable to load your activity.'
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadActivity()

    return () => {
      active = false
    }
  }, [date, token])

  // ------------------------------------------
  // DAILY CALCULATIONS
  // ------------------------------------------

  const totalSteps = useMemo(
    () => entries.reduce(
      (sum, entry) => sum + entry.steps,
      0
    ),
    [entries]
  )

  const totalMinutes = useMemo(
    () => entries.reduce(
      (sum, entry) => sum + entry.durationMinutes,
      0
    ),
    [entries]
  )

  const totalCalories = useMemo(
    () => entries.reduce(
      (sum, entry) => sum + entry.caloriesBurned,
      0
    ),
    [entries]
  )

  const stepProgress = stepGoal > 0
    ? Math.min(100, Math.round((totalSteps / stepGoal) * 100))
    : 0

  // ------------------------------------------
  // WEEKLY AND MONTHLY CALCULATIONS
  // ------------------------------------------

  const weeklyEntries = summary.filter(
    day => day.date >= shiftDate(date, -6) && day.date <= date
  )

  const weeklySteps = weeklyEntries.reduce(
    (sum, day) => sum + day.totalSteps,
    0
  )

  const weeklyMinutes = weeklyEntries.reduce(
    (sum, day) => sum + day.totalMinutes,
    0
  )

  const weeklyCalories = weeklyEntries.reduce(
    (sum, day) => sum + day.totalCalories,
    0
  )

  const monthlySteps = summary.reduce(
    (sum, day) => sum + day.totalSteps,
    0
  )

  const monthlyMinutes = summary.reduce(
    (sum, day) => sum + day.totalMinutes,
    0
  )

  // ------------------------------------------
  // LIVE CALORIE PREVIEW
  // ------------------------------------------

  const estimatedCalories = calculateCalories(
    activityType,
    Number(duration),
    weightKg
  )

  // ------------------------------------------
  // ADD ACTIVITY
  // ------------------------------------------

  function addActivity() {
    if (!title.trim()) {
      setError('Please enter an activity name.')
      return
    }

    const durationValue = Number(duration)
    const stepValue = Number(steps)

    if (
      !Number.isFinite(durationValue) ||
      durationValue <= 0 ||
      durationValue > 1440
    ) {
      setError('Enter a valid duration between 1 and 1440 minutes.')
      return
    }

    if (
      !Number.isInteger(stepValue) ||
      stepValue < 0 ||
      stepValue > 100000
    ) {
      setError('Please enter a valid step count.')
      return
    }

    if (weightKg <= 0) {
      setError('Please add your weight in My Profile before tracking activities.')
      return
    }

    const calorieValue = calculateCalories(
      activityType,
      durationValue,
      weightKg
    )

    const newEntry: ActivityEntry = {
      activityType,
      title: title.trim(),
      durationMinutes: durationValue,
      steps: stepValue,
      caloriesBurned: calorieValue,
      notes: notes.trim()
    }

    setEntries(previous => [...previous, newEntry])

    setTitle('')
    setDuration('')
    setSteps('0')
    setNotes('')

    setError('')
    setMessage('Activity added! Save your changes to keep it.')
  }

  // ------------------------------------------
  // DELETE ACTIVITY
  // ------------------------------------------

  function deleteActivity(index: number) {
    setEntries(previous =>
      previous.filter((_, i) => i !== index)
    )

    setMessage('Activity removed. Save your changes to keep it deleted.')
  }

  // ------------------------------------------
  // SAVE ACTIVITY TO MONGODB
  // ------------------------------------------

  async function saveActivity() {
    if (!token) {
      setError('Please log in again.')
      return
    }

    if (entries.length > 0 && weightKg <= 0) {
      setError('Please add your weight in My Profile first.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const response = await axios.put(
        API,
        {
          date,
          dailyStepGoal: Number(stepGoal),
          entries
        },
        { headers }
      )

      setEntries(response.data.activity.entries ?? [])

      setMessage('Your activity has been saved successfully! 💜')

      const summaryResponse = await axios.get(`${API}/summary`, {
        params: {
          startDate: getMonthStart(date),
          endDate: getMonthEnd(date)
        },
        headers
      })

      setSummary(summaryResponse.data.summary ?? [])

    } catch (err: any) {
      console.error('Activity save error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to save your activity. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const activityTypes = [
    'Walking',
    'Running',
    'Cycling',
    'Yoga',
    'Gym',
    'Dance',
    'Sports',
    'Other'
  ]

  // ------------------------------------------
  // PAGE UI
  // ------------------------------------------

  return (
    <div style={styles.page}>

      {/* HEADER */}

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '28px'
      }}>
        <div>
          <div style={{
            color: '#8061c9',
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '1px',
            marginBottom: '7px'
          }}>
            ELORA / ACTIVITY
          </div>

          <h1 style={{ margin: 0, fontSize: '29px' }}>
            Activity Tracker
          </h1>

          <p style={{ color: '#827b91', marginTop: '8px' }}>
            Move more, stay active and celebrate your progress.
          </p>
        </div>

        <button
          onClick={saveActivity}
          disabled={saving || loading}
          style={{
            ...styles.button,
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            opacity: saving || loading ? 0.6 : 1
          }}
        >
          <Save size={17} />
          {saving ? 'Saving...' : 'Save Activity'}
        </button>
      </div>

      {/* ALERTS */}

      {error && (
        <div style={{
          background: '#fff0f0',
          color: '#b33a45',
          padding: '13px 16px',
          borderRadius: '10px',
          marginBottom: '18px'
        }}>
          <AlertCircle
            size={16}
            style={{ verticalAlign: 'middle', marginRight: '7px' }}
          />
          {error}
        </div>
      )}

      {message && (
        <div style={{
          background: '#f0ebfa',
          color: '#7155b4',
          padding: '13px 16px',
          borderRadius: '10px',
          marginBottom: '18px'
        }}>
          {message}
        </div>
      )}

      {loading ? (
        <div style={styles.card}>
          Loading your activity...
        </div>
      ) : (
        <>

          {/* DATE AND STEP GOAL */}

          <div style={{
            ...styles.card,
            display: 'flex',
            flexWrap: 'wrap',
            gap: '22px',
            alignItems: 'end',
            marginBottom: '22px'
          }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={styles.label}>
                <CalendarDays size={14} style={{ verticalAlign: 'middle' }} />
                {' '}Select date
              </label>

              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                style={styles.input}
              />
            </div>

            <div style={{ flex: '1 1 200px' }}>
              <label style={styles.label}>
                <Target size={14} style={{ verticalAlign: 'middle' }} />
                {' '}Daily step goal
              </label>

              <input
                type="number"
                min="0"
                max="100000"
                value={stepGoal}
                onChange={e => setStepGoal(Number(e.target.value))}
                style={styles.input}
              />
            </div>

            <div style={{
              flex: '1 1 150px',
              color: '#8061c9',
              fontSize: '14px',
              fontWeight: 600
            }}>
              Your profile weight: {weightKg > 0 ? `${weightKg} kg` : 'Not added'}
            </div>
          </div>

          {/* MAIN STATISTICS */}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            {[
              {
                icon: <Footprints size={22} />,
                label: 'Total steps',
                value: totalSteps.toLocaleString('en-IN')
              },
              {
                icon: <Clock size={22} />,
                label: 'Exercise duration',
                value: formatDuration(totalMinutes)
              },
              {
                icon: <Flame size={22} />,
                label: 'Estimated calories burned',
                value: `${Math.round(totalCalories)} kcal`
              },
              {
                icon: <ActivityIcon size={22} />,
                label: 'Activities recorded',
                value: entries.length
              }
            ].map((item, index) => (
              <div key={index} style={styles.card}>
                <div style={{ color: '#8061c9', marginBottom: '13px' }}>
                  {item.icon}
                </div>

                <div style={{ color: '#827b91', fontSize: '13px' }}>
                  {item.label}
                </div>

                <div style={{
                  fontSize: '23px',
                  fontWeight: 700,
                  marginTop: '7px'
                }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          {/* STEP PROGRESS */}

          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '13px',
              flexWrap: 'wrap',
              gap: '8px'
            }}>
              <h2 style={{
                fontSize: '18px',
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '9px'
              }}>
                <Footprints color="#8061c9" size={21} />
                Daily Step Goal
              </h2>

              <strong style={{ color: '#8061c9' }}>
                {stepProgress}%
              </strong>
            </div>

            <div style={{
              height: '13px',
              borderRadius: '20px',
              background: '#eeeaf5',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${stepProgress}%`,
                height: '100%',
                background: '#8061c9',
                borderRadius: '20px',
                transition: 'width 0.3s'
              }} />
            </div>

            <p style={{
              color: '#827b91',
              fontSize: '13px',
              marginBottom: 0
            }}>
              {totalSteps.toLocaleString('en-IN')} steps out of {stepGoal.toLocaleString('en-IN')} steps
            </p>
          </div>

          {/* ADD ACTIVITY */}

          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <h2 style={{
              fontSize: '19px',
              marginTop: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '9px'
            }}>
              <Plus size={20} color="#8061c9" />
              Add Activity
            </h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '16px'
            }}>
              <div>
                <label style={styles.label}>Activity type</label>

                <select
                  value={activityType}
                  onChange={e => setActivityType(e.target.value)}
                  style={styles.input}
                >
                  {activityTypes.map(type => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={styles.label}>Activity name</label>

                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Morning walk"
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.label}>Duration (minutes)</label>

                <input
                  type="number"
                  min="1"
                  max="1440"
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  placeholder="e.g. 30"
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.label}>Steps</label>

                <input
                  type="number"
                  min="0"
                  value={steps}
                  onChange={e => setSteps(e.target.value)}
                  placeholder="e.g. 3000"
                  style={styles.input}
                />
              </div>

              {/* AUTOMATIC CALORIE ESTIMATION */}

              <div>
                <label style={styles.label}>
                  Estimated calories burned
                </label>

                <div style={{
                  ...styles.input,
                  background: '#f5f1fb',
                  color: '#8061c9',
                  fontWeight: 700,
                  minHeight: '42px'
                }}>
                  {weightKg > 0 && Number(duration) > 0
                    ? `${estimatedCalories} kcal`
                    : 'Enter duration to calculate'}
                </div>

                <small style={{ color: '#827b91' }}>
                  Automatically estimated using your weight and activity.
                </small>
              </div>

              <div>
                <label style={styles.label}>Notes (optional)</label>

                <input
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="How did your workout go?"
                  style={styles.input}
                />
              </div>
            </div>

            {weightKg <= 0 && (
              <p style={{
                color: '#b36c31',
                background: '#fff7ec',
                padding: '11px',
                borderRadius: '8px',
                fontSize: '13px'
              }}>
                Please add your body weight in My Profile to enable automatic calorie calculation.
              </p>
            )}

            <button
              onClick={addActivity}
              disabled={weightKg <= 0}
              style={{
                ...styles.button,
                marginTop: '18px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                opacity: weightKg <= 0 ? 0.5 : 1
              }}
            >
              <Plus size={17} />
              Add Activity
            </button>
          </div>

          {/* TODAY'S ACTIVITIES */}

          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              Today's Activities
            </h2>

            {entries.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '35px 10px',
                color: '#827b91'
              }}>
                <ActivityIcon size={36} color="#b7a8d9" />

                <p>No activities recorded for this date.</p>

                <p style={{ fontSize: '13px' }}>
                  Add your first activity above!
                </p>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {entries.map((entry, index) => (
                  <div
                    key={entry._id || index}
                    style={{
                      border: '1px solid #eeeaf5',
                      borderRadius: '12px',
                      padding: '16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '13px',
                      flex: '1 1 200px'
                    }}>
                      <div style={{
                        background: '#f2eef9',
                        color: '#8061c9',
                        padding: '12px',
                        borderRadius: '11px'
                      }}>
                        <ActivityIcon size={21} />
                      </div>

                      <div>
                        <strong>{entry.title}</strong>

                        <div style={{
                          color: '#8061c9',
                          fontSize: '13px',
                          marginTop: '4px'
                        }}>
                          {entry.activityType}
                        </div>

                        {entry.notes && (
                          <div style={{
                            color: '#827b91',
                            fontSize: '12px',
                            marginTop: '5px'
                          }}>
                            {entry.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{
                      color: '#827b91',
                      fontSize: '13px'
                    }}>
                      <div>
                        {formatDuration(entry.durationMinutes)}
                      </div>

                      <div style={{ marginTop: '5px' }}>
                        {entry.steps.toLocaleString('en-IN')} steps
                      </div>

                      <strong style={{
                        display: 'block',
                        color: '#655e75',
                        marginTop: '5px'
                      }}>
                        {entry.caloriesBurned} kcal
                      </strong>
                    </div>

                    <button
                      onClick={() => deleteActivity(index)}
                      title="Delete activity"
                      style={{
                        background: '#fff1f1',
                        color: '#d16a70',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '9px',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* WEEKLY AND MONTHLY REPORTS */}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            <div style={styles.card}>
              <CalendarDays size={22} color="#8061c9" />

              <p style={{ color: '#827b91', fontSize: '13px' }}>
                Last 7 days · Steps
              </p>

              <strong style={{ fontSize: '25px' }}>
                {weeklySteps.toLocaleString('en-IN')}
              </strong>
            </div>

            <div style={styles.card}>
              <Clock size={22} color="#8061c9" />

              <p style={{ color: '#827b91', fontSize: '13px' }}>
                Last 7 days · Exercise
              </p>

              <strong style={{ fontSize: '25px' }}>
                {formatDuration(weeklyMinutes)}
              </strong>
            </div>

            <div style={styles.card}>
              <Flame size={22} color="#8061c9" />

              <p style={{ color: '#827b91', fontSize: '13px' }}>
                Last 7 days · Calories
              </p>

              <strong style={{ fontSize: '25px' }}>
                {Math.round(weeklyCalories)} kcal
              </strong>
            </div>

            <div style={styles.card}>
              <TrendingUp size={22} color="#8061c9" />

              <p style={{ color: '#827b91', fontSize: '13px' }}>
                This month · Steps
              </p>

              <strong style={{ fontSize: '25px' }}>
                {monthlySteps.toLocaleString('en-IN')}
              </strong>

              <p style={{ color: '#827b91', fontSize: '12px' }}>
                {formatDuration(monthlyMinutes)} exercise
              </p>
            </div>
          </div>

          {/* MONTHLY HISTORY */}

          <div style={styles.card}>
            <h2 style={{
              fontSize: '19px',
              marginTop: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '9px'
            }}>
              <TrendingUp size={20} color="#8061c9" />
              Monthly Activity History
            </h2>

            {summary.length === 0 ? (
              <p style={{ color: '#827b91', fontSize: '14px' }}>
                Your saved activity history will appear here.
              </p>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {summary.slice().reverse().map(day => (
                  <div
                    key={day.date}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                      padding: '12px 0',
                      borderBottom: '1px solid #f0edf5'
                    }}
                  >
                    <strong>{day.date}</strong>

                    <span style={{
                      color: '#827b91',
                      fontSize: '13px'
                    }}>
                      {day.totalSteps.toLocaleString('en-IN')} steps
                    </span>

                    <span style={{
                      color: '#827b91',
                      fontSize: '13px'
                    }}>
                      {formatDuration(day.totalMinutes)}
                    </span>

                    <span style={{
                      color: '#8061c9',
                      fontWeight: 600,
                      fontSize: '13px'
                    }}>
                      {day.totalCalories} kcal
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default Activity


