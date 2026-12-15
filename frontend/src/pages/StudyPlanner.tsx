
import { useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  BookOpen,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Target,
  CalendarDays,
  Save,
  TrendingUp
} from 'lucide-react'

interface StudyTask {
  _id?: string
  subject: string
  title: string
  startTime: string
  endTime: string
  durationMinutes: number
  completed: boolean
  notes: string
}

interface StudyPlan {
  date: string
  dailyTargetMinutes: number
  tasks: StudyTask[]
}

interface SummaryDay {
  date: string
  totalMinutes: number
  completedMinutes: number
  totalTasks: number
  completedTasks: number
  subjects: Record<string, {
    totalMinutes: number
    completedMinutes: number
  }>
}

const API = 'http://localhost:5000/api/study'

function getToday() {
  const date = new Date()
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

function getDuration(start: string, end: string) {
  if (!start || !end) return 0

  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)

  let minutes = (eh * 60 + em) - (sh * 60 + sm)

  if (minutes < 0) minutes += 1440

  return minutes
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60

  if (hours === 0) return `${mins} min`
  if (mins === 0) return `${hours} hr`

  return `${hours} hr ${mins} min`
}

function shiftDate(date: string, days: number) {
  const result = new Date(`${date}T12:00:00`)
  result.setDate(result.getDate() + days)

  const year = result.getFullYear()
  const month = String(result.getMonth() + 1).padStart(2, '0')
  const day = String(result.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const initialPlan: StudyPlan = {
  date: getToday(),
  dailyTargetMinutes: 120,
  tasks: []
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f8f7fc',
    padding: '32px',
    color: '#29253a',
    fontFamily: 'Inter, sans-serif'
  } as React.CSSProperties,

  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '16px',
    marginBottom: '28px'
  },

  card: {
    background: '#ffffff',
    border: '1px solid #eeeaf5',
    borderRadius: '16px',
    padding: '22px',
    boxShadow: '0 4px 15px rgba(50,30,80,0.035)'
  },

  input: {
    width: '100%',
    padding: '11px 12px',
    border: '1px solid #e5e0ed',
    borderRadius: '9px',
    outline: 'none',
    fontSize: '14px',
    boxSizing: 'border-box' as const,
    background: '#fff',
    color: '#29253a'
  },

  label: {
    display: 'block',
    fontSize: '13px',
    fontWeight: 600,
    marginBottom: '7px',
    color: '#655e75'
  },

  primaryButton: {
    background: '#8061c9',
    color: '#fff',
    border: 'none',
    borderRadius: '9px',
    padding: '11px 18px',
    fontWeight: 600,
    cursor: 'pointer'
  } as React.CSSProperties,

  secondaryButton: {
    background: '#f2eef9',
    color: '#7155b4',
    border: 'none',
    borderRadius: '9px',
    padding: '10px 15px',
    fontWeight: 600,
    cursor: 'pointer'
  } as React.CSSProperties
}

function StudyPlanner() {
  const [date, setDate] = useState(getToday())
  const [target, setTarget] = useState(120)
  const [tasks, setTasks] = useState<StudyTask[]>([])
  const [summary, setSummary] = useState<SummaryDay[]>([])

  const [subject, setSubject] = useState('')
  const [title, setTitle] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [notes, setNotes] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const token = sessionStorage.getItem('token')

  const headers = {
    Authorization: `Bearer ${token}`
  }

  // Load selected day's study plan and monthly summary
  useEffect(() => {
    let active = true

    async function loadStudyData() {
      setLoading(true)
      setError('')
      setMessage('')

      try {
        if (!token) {
          throw new Error('Please log in again to access your study planner.')
        }

        const monthStart = `${date.slice(0, 7)}-01`
        const monthEnd = shiftDate(date.slice(0, 7) + '-01', 31)

        const [planResponse, summaryResponse] = await Promise.all([
          axios.get(`${API}?date=${date}`, { headers }),
          axios.get(`${API}/summary`, {
            params: {
              startDate: monthStart,
              endDate: monthEnd
            },
            headers
          })
        ])

        if (!active) return

        const plan = planResponse.data.plan

        setTarget(plan.dailyTargetMinutes ?? 120)
        setTasks(plan.tasks ?? [])
        setSummary(summaryResponse.data.summary ?? [])

      } catch (err: any) {
        if (!active) return

        console.error('Study planner loading error:', err)
        setError(
          err.response?.data?.message ||
          err.message ||
          'Unable to load your study planner.'
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    loadStudyData()

    return () => {
      active = false
    }
  }, [date, token])

  const totalMinutes = useMemo(
    () => tasks.reduce((sum, task) => sum + task.durationMinutes, 0),
    [tasks]
  )

  const completedMinutes = useMemo(
    () => tasks
      .filter(task => task.completed)
      .reduce((sum, task) => sum + task.durationMinutes, 0),
    [tasks]
  )

  const completedTasks = tasks.filter(task => task.completed).length

  const progress = target > 0
    ? Math.min(100, Math.round((completedMinutes / target) * 100))
    : 0

  const weeklySummary = summary.filter(
    day => day.date >= shiftDate(date, -6) && day.date <= date
  )

  const weeklyMinutes = weeklySummary.reduce(
    (sum, day) => sum + day.completedMinutes,
    0
  )

  const monthlyMinutes = summary.reduce(
    (sum, day) => sum + day.completedMinutes,
    0
  )

  const subjectStats = useMemo(() => {
    const result: Record<string, number> = {}

    tasks.forEach(task => {
      if (task.completed) {
        result[task.subject] =
          (result[task.subject] || 0) + task.durationMinutes
      }
    })

    return Object.entries(result)
      .sort((a, b) => b[1] - a[1])
  }, [tasks])

  function addTask() {
    if (!subject.trim() || !title.trim()) {
      setError('Please enter both subject and task name.')
      return
    }

    if (startTime && endTime && startTime === endTime) {
      setError('Start time and end time cannot be the same.')
      return
    }

    const duration = getDuration(startTime, endTime)

    if (!duration) {
      setError('Please enter valid start and end times.')
      return
    }

    const newTask: StudyTask = {
      subject: subject.trim(),
      title: title.trim(),
      startTime,
      endTime,
      durationMinutes: duration,
      completed: false,
      notes: notes.trim()
    }

    setTasks(previous => [...previous, newTask])

    setSubject('')
    setTitle('')
    setStartTime('')
    setEndTime('')
    setNotes('')
    setError('')
    setMessage('Task added! Remember to save your study plan.')
  }

  function toggleTask(index: number) {
    setTasks(previous =>
      previous.map((task, i) =>
        i === index
          ? { ...task, completed: !task.completed }
          : task
      )
    )

    setMessage('Task status changed. Save your plan to keep the change.')
  }

  function deleteTask(index: number) {
    setTasks(previous => previous.filter((_, i) => i !== index))
    setMessage('Task removed. Save your plan to keep the change.')
  }

  async function savePlan() {
    if (!token) {
      setError('Please log in again.')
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
          dailyTargetMinutes: Number(target),
          tasks
        },
        { headers }
      )

      setTasks(response.data.plan.tasks ?? [])
      setMessage('Your study plan has been saved successfully! 💜')

      // Refresh monthly progress after saving
      const monthStart = `${date.slice(0, 7)}-01`
      const monthEnd = shiftDate(monthStart, 31)

      const summaryResponse = await axios.get(`${API}/summary`, {
        params: {
          startDate: monthStart,
          endDate: monthEnd
        },
        headers
      })

      setSummary(summaryResponse.data.summary ?? [])

    } catch (err: any) {
      console.error('Study plan save error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to save your study plan. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <div>
          <div style={{
            color: '#8061c9',
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '1px',
            marginBottom: '7px'
          }}>
            ELORA / STUDY
          </div>

          <h1 style={{ margin: 0, fontSize: '29px' }}>
            Study Planner
          </h1>

          <p style={{ color: '#827b91', marginTop: '8px' }}>
            Plan your sessions, stay consistent and reach your study goals.
          </p>
        </div>

        <button
          onClick={savePlan}
          disabled={saving || loading}
          style={{
            ...styles.primaryButton,
            display: 'flex',
            alignItems: 'center',
            gap: '9px',
            opacity: saving || loading ? 0.6 : 1
          }}
        >
          <Save size={17} />
          {saving ? 'Saving...' : 'Save Study Plan'}
        </button>
      </div>

      {error && (
        <div style={{
          background: '#fff0f0',
          color: '#b33a45',
          padding: '13px 16px',
          borderRadius: '10px',
          marginBottom: '18px'
        }}>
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
        <div style={styles.card}>Loading your study planner...</div>
      ) : (
        <>
          {/* Date and daily target */}
          <div style={{
            ...styles.card,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'end',
            gap: '22px',
            marginBottom: '20px'
          }}>
            <div style={{ flex: '1 1 200px' }}>
              <label style={styles.label}>
                <CalendarDays size={14} style={{ verticalAlign: 'middle' }} /> Select date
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
                <Target size={14} style={{ verticalAlign: 'middle' }} /> Daily study target (minutes)
              </label>
              <input
                type="number"
                min="0"
                max="1440"
                value={target}
                onChange={e => setTarget(Number(e.target.value))}
                style={styles.input}
              />
              <small style={{ color: '#827b91' }}>
                {formatDuration(target)} target
              </small>
            </div>
          </div>

          {/* Progress cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            {[
              {
                icon: <Clock size={20} />,
                label: 'Planned study time',
                value: formatDuration(totalMinutes)
              },
              {
                icon: <CheckCircle2 size={20} />,
                label: 'Completed study time',
                value: formatDuration(completedMinutes)
              },
              {
                icon: <BookOpen size={20} />,
                label: 'Completed tasks',
                value: `${completedTasks}/${tasks.length}`
              },
              {
                icon: <TrendingUp size={20} />,
                label: 'Daily target progress',
                value: `${progress}%`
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

          {/* Daily progress bar */}
          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '12px'
            }}>
              <strong>Today's study progress</strong>
              <strong style={{ color: '#8061c9' }}>{progress}%</strong>
            </div>

            <div style={{
              height: '11px',
              borderRadius: '20px',
              background: '#eeeaf5',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${progress}%`,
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
              {formatDuration(completedMinutes)} completed out of {formatDuration(target)}
            </p>
          </div>

          {/* Add new task */}
          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <h2 style={{
              fontSize: '19px',
              marginTop: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '9px'
            }}>
              <Plus size={20} color="#8061c9" />
              Add Study Session
            </h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: '16px'
            }}>
              <div>
                <label style={styles.label}>Subject</label>
                <input
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g. Java, DBMS, DSA"
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.label}>Task name</label>
                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Complete arrays"
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.label}>Start time</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div>
                <label style={styles.label}>End time</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  style={styles.input}
                />
              </div>

              <div style={{ gridColumn: '1 / -1' }}>
                <label style={styles.label}>Notes (optional)</label>
                <input
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="What do you want to cover in this session?"
                  style={styles.input}
                />
              </div>
            </div>

            <button
              onClick={addTask}
              style={{
                ...styles.primaryButton,
                marginTop: '18px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Plus size={17} />
              Add Session
            </button>
          </div>

          {/* Study task list */}
          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              Your Study Sessions
            </h2>

            {tasks.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '35px 10px',
                color: '#827b91'
              }}>
                <BookOpen size={35} color="#b7a8d9" />
                <p>No study sessions added for this date.</p>
                <p style={{ fontSize: '13px' }}>
                  Add your first session above!
                </p>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {tasks.map((task, index) => (
                  <div
                    key={task._id || index}
                    style={{
                      border: '1px solid #eeeaf5',
                      borderRadius: '12px',
                      padding: '16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      background: task.completed ? '#faf8fd' : '#fff'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '13px',
                      flex: '1 1 230px'
                    }}>
                      <button
                        onClick={() => toggleTask(index)}
                        title="Toggle completion"
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: task.completed ? '#6eae83' : '#b5adc4',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        <CheckCircle2 size={23} />
                      </button>

                      <div>
                        <div style={{
                          fontWeight: 700,
                          textDecoration: task.completed ? 'line-through' : 'none',
                          color: task.completed ? '#91899d' : '#29253a'
                        }}>
                          {task.title}
                        </div>

                        <div style={{
                          color: '#8061c9',
                          fontSize: '13px',
                          marginTop: '4px'
                        }}>
                          {task.subject}
                        </div>

                        {task.notes && (
                          <div style={{
                            color: '#827b91',
                            fontSize: '12px',
                            marginTop: '5px'
                          }}>
                            {task.notes}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{
                      color: '#827b91',
                      fontSize: '13px'
                    }}>
                      <div>
                        {task.startTime} – {task.endTime}
                      </div>
                      <strong style={{
                        display: 'block',
                        color: '#655e75',
                        marginTop: '5px'
                      }}>
                        {formatDuration(task.durationMinutes)}
                      </strong>
                    </div>

                    <button
                      onClick={() => deleteTask(index)}
                      title="Delete session"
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

          {/* Weekly and monthly summaries */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            <div style={styles.card}>
              <div style={{ color: '#8061c9', marginBottom: '10px' }}>
                <CalendarDays size={21} />
              </div>
              <div style={{ color: '#827b91', fontSize: '13px' }}>
                Last 7 days · Completed study
              </div>
              <div style={{
                fontSize: '25px',
                fontWeight: 700,
                marginTop: '8px'
              }}>
                {formatDuration(weeklyMinutes)}
              </div>
            </div>

            <div style={styles.card}>
              <div style={{ color: '#8061c9', marginBottom: '10px' }}>
                <TrendingUp size={21} />
              </div>
              <div style={{ color: '#827b91', fontSize: '13px' }}>
                This month · Completed study
              </div>
              <div style={{
                fontSize: '25px',
                fontWeight: 700,
                marginTop: '8px'
              }}>
                {formatDuration(monthlyMinutes)}
              </div>
            </div>
          </div>

          {/* Subject-wise progress */}
          <div style={styles.card}>
            <h2 style={{ fontSize: '19px', marginTop: 0 }}>
              Today's Subject Progress
            </h2>

            {subjectStats.length === 0 ? (
              <p style={{ color: '#827b91', fontSize: '14px' }}>
                Complete a study session to see your subject-wise progress.
              </p>
            ) : (
              subjectStats.map(([name, minutes]) => (
                <div key={name} style={{ marginBottom: '17px' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: '7px',
                    fontSize: '14px'
                  }}>
                    <strong>{name}</strong>
                    <span style={{ color: '#827b91' }}>
                      {formatDuration(minutes)}
                    </span>
                  </div>

                  <div style={{
                    height: '8px',
                    background: '#eeeaf5',
                    borderRadius: '20px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      width: `${totalMinutes ? Math.min(100, minutes / totalMinutes * 100) : 0}%`,
                      height: '100%',
                      background: '#987bd6',
                      borderRadius: '20px'
                    }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default StudyPlanner

