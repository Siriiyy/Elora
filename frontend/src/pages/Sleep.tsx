
import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import axios from 'axios'
import {
  Moon,
  Sun,
  Clock,
  Target,
  Save,
  CalendarDays,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  BedDouble
} from 'lucide-react'

interface SleepRecord {
  date: string
  bedtime: string
  wakeTime: string
  durationMinutes: number
  sleepGoalMinutes: number
  notes: string
}

interface SleepHistory {
  date: string
  bedtime: string
  wakeTime: string
  durationMinutes: number
  sleepGoalMinutes: number
  goalAchieved: boolean
}

const API = 'http://localhost:5000/api/sleep'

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

  return `${date.slice(0, 7)}-${String(lastDay).padStart(2, '0')}`
}

function calculateDuration(bedtime: string, wakeTime: string) {
  if (!bedtime || !wakeTime) return 0

  const [bedHour, bedMinute] = bedtime.split(':').map(Number)
  const [wakeHour, wakeMinute] = wakeTime.split(':').map(Number)

  const bedMinutes = bedHour * 60 + bedMinute
  let wakeMinutes = wakeHour * 60 + wakeMinute

  if (wakeMinutes <= bedMinutes) {
    wakeMinutes += 24 * 60
  }

  return wakeMinutes - bedMinutes
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60

  if (hours === 0) return `${mins} min`
  if (mins === 0) return `${hours} hr`

  return `${hours} hr ${mins} min`
}

function formatTime(time: string) {
  if (!time) return '--'

  const [hours, minutes] = time.split(':').map(Number)
  const period = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12

  return `${displayHour}:${String(minutes).padStart(2, '0')} ${period}`
}

function getMonthName(date: string) {
  const [year, month] = date.split('-').map(Number)

  return new Date(year, month - 1, 1).toLocaleDateString(
    'en-IN',
    { month: 'long', year: 'numeric' }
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

function Sleep() {
  const [date, setDate] = useState(getToday())
  const [bedtime, setBedtime] = useState('23:00')
  const [wakeTime, setWakeTime] = useState('07:00')
  const [sleepGoal, setSleepGoal] = useState(480)
  const [notes, setNotes] = useState('')

  const [savedRecord, setSavedRecord] = useState<SleepRecord | null>(null)
  const [weeklyHistory, setWeeklyHistory] = useState<SleepHistory[]>([])
  const [monthlyHistory, setMonthlyHistory] = useState<SleepHistory[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const token = sessionStorage.getItem('token')

  const headers = {
    Authorization: `Bearer ${token}`
  }

  // ------------------------------------------
  // LOAD SLEEP RECORDS
  // ------------------------------------------

  async function loadSleepData(selectedDate: string) {
    const monthStart = getMonthStart(selectedDate)
    const monthEnd = getMonthEnd(selectedDate)

    const weekStart = shiftDate(selectedDate, -6)

    const [sleepResponse, weeklyResponse, monthlyResponse] =
      await Promise.all([
        axios.get(`${API}?date=${selectedDate}`, { headers }),

        axios.get(`${API}/summary`, {
          params: {
            startDate: weekStart,
            endDate: selectedDate
          },
          headers
        }),

        axios.get(`${API}/summary`, {
          params: {
            startDate: monthStart,
            endDate: monthEnd
          },
          headers
        })
      ])

    const record = sleepResponse.data.sleep

    if (record) {
      setBedtime(record.bedtime)
      setWakeTime(record.wakeTime)
      setSleepGoal(record.sleepGoalMinutes)
      setNotes(record.notes || '')
      setSavedRecord(record)
    } else {
      setBedtime('23:00')
      setWakeTime('07:00')
      setSleepGoal(480)
      setNotes('')
      setSavedRecord(null)
    }

    setWeeklyHistory(weeklyResponse.data.history || [])
    setMonthlyHistory(monthlyResponse.data.history || [])
  }

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      setMessage('')

      try {
        if (!token) {
          throw new Error('Please log in again.')
        }

        await loadSleepData(date)
      } catch (err: any) {
        if (!active) return

        console.error('Sleep loading error:', err)

        setError(
          err.response?.data?.message ||
          err.message ||
          'Unable to load your sleep records.'
        )
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [date, token])

  // ------------------------------------------
  // SLEEP CALCULATIONS
  // ------------------------------------------

  const durationMinutes = useMemo(
    () => calculateDuration(bedtime, wakeTime),
    [bedtime, wakeTime]
  )

  const progress = sleepGoal > 0
    ? Math.min(100, Math.round((durationMinutes / sleepGoal) * 100))
    : 0

  const goalAchieved = durationMinutes >= sleepGoal

  const weeklyAverage = weeklyHistory.length
    ? Math.round(
        weeklyHistory.reduce(
          (sum, record) => sum + record.durationMinutes,
          0
        ) / weeklyHistory.length
      )
    : 0

  const monthlyAverage = monthlyHistory.length
    ? Math.round(
        monthlyHistory.reduce(
          (sum, record) => sum + record.durationMinutes,
          0
        ) / monthlyHistory.length
      )
    : 0

  const monthlyGoalsAchieved = monthlyHistory.filter(
    record => record.goalAchieved
  ).length

  const monthlyGoalRate = monthlyHistory.length
    ? Math.round(
        (monthlyGoalsAchieved / monthlyHistory.length) * 100
      )
    : 0

  // ------------------------------------------
  // CREATE FULL MONTH CALENDAR
  // ------------------------------------------

  const calendarDays = useMemo(() => {
    const [year, month] = date.split('-').map(Number)

    const totalDays = new Date(year, month, 0).getDate()
    const firstWeekday = new Date(year, month - 1, 1).getDay()

    const days: (string | null)[] = []

    for (let i = 0; i < firstWeekday; i++) {
      days.push(null)
    }

    for (let day = 1; day <= totalDays; day++) {
      days.push(
        `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
      )
    }

    return days
  }, [date])

  const monthlyRecordMap = useMemo(() => {
    return new Map(
      monthlyHistory.map(record => [record.date, record])
    )
  }, [monthlyHistory])

  // ------------------------------------------
  // SAVE SLEEP RECORD
  // ------------------------------------------

  async function saveSleep() {
    if (!token) {
      setError('Please log in again.')
      return
    }

    if (durationMinutes <= 0 || durationMinutes > 1440) {
      setError('Please enter valid bedtime and wake-up times.')
      return
    }

    if (
      !Number.isInteger(sleepGoal) ||
      sleepGoal < 1 ||
      sleepGoal > 1440
    ) {
      setError('Please enter a valid sleep goal.')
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
          bedtime,
          wakeTime,
          sleepGoalMinutes: sleepGoal,
          notes
        },
        { headers }
      )

      setSavedRecord(response.data.sleep)

      // Refresh weekly and monthly records after saving
      await loadSleepData(date)

      setMessage('Your sleep record has been saved successfully! 💜')
    } catch (err: any) {
      console.error('Sleep save error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to save your sleep record. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ------------------------------------------
  // UI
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
            ELORA / SLEEP
          </div>

          <h1 style={{ margin: 0, fontSize: '29px' }}>
            Sleep Tracker
          </h1>

          <p style={{ color: '#827b91', marginTop: '8px' }}>
            Rest well, recharge and build a healthier sleep routine.
          </p>
        </div>

        <button
          onClick={saveSleep}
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
          {saving ? 'Saving...' : 'Save Sleep Record'}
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
        <div style={styles.card}>Loading your sleep records...</div>
      ) : (
        <>

          {/* DATE AND GOAL */}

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
                {' '}Select sleep date
              </label>

              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                style={styles.input}
              />

              <small style={{ color: '#827b91' }}>
                Select the date you woke up.
              </small>
            </div>

            <div style={{ flex: '1 1 200px' }}>
              <label style={styles.label}>
                <Target size={14} style={{ verticalAlign: 'middle' }} />
                {' '}Daily sleep goal (hours)
              </label>

              <input
                type="number"
                min="1"
                max="24"
                step="0.5"
                value={sleepGoal / 60}
                onChange={e =>
                  setSleepGoal(Math.round(Number(e.target.value) * 60))
                }
                style={styles.input}
              />
            </div>
          </div>

          {/* SLEEP TIME INPUTS */}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            <div style={styles.card}>
              <div style={{
                background: '#f1edfb',
                color: '#8061c9',
                width: '43px',
                height: '43px',
                borderRadius: '12px',
                display: 'grid',
                placeItems: 'center',
                marginBottom: '16px'
              }}>
                <Moon size={22} />
              </div>

              <label style={styles.label}>Bedtime</label>

              <input
                type="time"
                value={bedtime}
                onChange={e => setBedtime(e.target.value)}
                style={styles.input}
              />

              <p style={{
                color: '#827b91',
                fontSize: '13px',
                marginBottom: 0
              }}>
                When did you go to sleep?
              </p>
            </div>

            <div style={styles.card}>
              <div style={{
                background: '#fff4e7',
                color: '#d99a4b',
                width: '43px',
                height: '43px',
                borderRadius: '12px',
                display: 'grid',
                placeItems: 'center',
                marginBottom: '16px'
              }}>
                <Sun size={22} />
              </div>

              <label style={styles.label}>Wake-up time</label>

              <input
                type="time"
                value={wakeTime}
                onChange={e => setWakeTime(e.target.value)}
                style={styles.input}
              />

              <p style={{
                color: '#827b91',
                fontSize: '13px',
                marginBottom: 0
              }}>
                When did you wake up?
              </p>
            </div>
          </div>

          {/* SLEEP DURATION */}

          <div style={{
            ...styles.card,
            marginBottom: '22px',
            background: 'linear-gradient(120deg, #f0ebfb, #fff8f1)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '15px'
            }}>
              <div>
                <div style={{
                  color: '#71648d',
                  fontSize: '14px',
                  fontWeight: 600
                }}>
                  Your total sleep duration
                </div>

                <div style={{
                  fontSize: '36px',
                  fontWeight: 750,
                  color: '#624a9e',
                  marginTop: '8px'
                }}>
                  {formatDuration(durationMinutes)}
                </div>

                <div style={{
                  color: '#827b91',
                  fontSize: '13px',
                  marginTop: '5px'
                }}>
                  {formatTime(bedtime)} to {formatTime(wakeTime)}
                </div>
              </div>

              <div style={{
                background: '#fff',
                borderRadius: '50%',
                width: '90px',
                height: '90px',
                display: 'grid',
                placeItems: 'center',
                color: '#8061c9'
              }}>
                <BedDouble size={39} />
              </div>
            </div>

            <div style={{
              height: '12px',
              background: 'rgba(128,97,201,0.15)',
              borderRadius: '20px',
              marginTop: '22px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: `${progress}%`,
                background: '#8061c9',
                borderRadius: '20px',
                transition: 'width 0.3s'
              }} />
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              marginTop: '12px'
            }}>
              <span style={{
                color: '#71648d',
                fontSize: '13px'
              }}>
                Goal: {formatDuration(sleepGoal)}
              </span>

              <strong style={{
                color: goalAchieved ? '#458c69' : '#a27639',
                fontSize: '13px'
              }}>
                {goalAchieved
                  ? 'Sleep goal achieved!'
                  : `${Math.max(0, sleepGoal - durationMinutes)} minutes to reach your goal`}
              </strong>
            </div>
          </div>

          {/* SLEEP NOTES */}

          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <h2 style={{ fontSize: '18px', marginTop: 0 }}>
              Sleep Notes
            </h2>

            <label style={styles.label}>
              How was your sleep?
            </label>

            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Write anything about your sleep routine, interruptions or how you felt after waking up..."
              rows={4}
              style={{
                ...styles.input,
                resize: 'vertical',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {/* WEEKLY AND MONTHLY STATISTICS */}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            <div style={styles.card}>
              <Clock size={22} color="#8061c9" />

              <p style={{ color: '#827b91', fontSize: '13px' }}>
                Last 7 days · Average sleep
              </p>

              <strong style={{ fontSize: '24px' }}>
                {formatDuration(weeklyAverage)}
              </strong>

              <p style={{ color: '#827b91', fontSize: '12px' }}>
                {weeklyHistory.length} recorded nights
              </p>
            </div>

            <div style={styles.card}>
              <TrendingUp size={22} color="#8061c9" />

              <p style={{ color: '#827b91', fontSize: '13px' }}>
                {getMonthName(date)} · Average sleep
              </p>

              <strong style={{ fontSize: '24px' }}>
                {formatDuration(monthlyAverage)}
              </strong>

              <p style={{ color: '#827b91', fontSize: '12px' }}>
                {monthlyHistory.length} recorded nights
              </p>
            </div>

            <div style={styles.card}>
              <CheckCircle2 size={22} color="#5a9b79" />

              <p style={{ color: '#827b91', fontSize: '13px' }}>
                {getMonthName(date)} · Goals achieved
              </p>

              <strong style={{ fontSize: '24px' }}>
                {monthlyGoalsAchieved} / {monthlyHistory.length}
              </strong>

              <p style={{ color: '#827b91', fontSize: '12px' }}>
                {monthlyGoalRate}% of recorded nights
              </p>
            </div>
          </div>

          {/* LAST 7 DAYS HISTORY */}

          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <h2 style={{
              fontSize: '19px',
              marginTop: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '9px'
            }}>
              <Clock size={20} color="#8061c9" />
              Last 7 Days Sleep History
            </h2>

            <p style={{ color: '#827b91', fontSize: '13px' }}>
              Sleep records from {shiftDate(date, -6)} to {date}.
            </p>

            {weeklyHistory.length === 0 ? (
              <p style={{ color: '#827b91', fontSize: '14px' }}>
                No sleep records saved for these seven days.
              </p>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {weeklyHistory.slice().reverse().map(record => (
                  <div
                    key={record.date}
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
                    <div>
                      <strong>{record.date}</strong>

                      <div style={{
                        color: '#827b91',
                        fontSize: '12px',
                        marginTop: '4px'
                      }}>
                        {formatTime(record.bedtime)} – {formatTime(record.wakeTime)}
                      </div>
                    </div>

                    <strong style={{ color: '#8061c9' }}>
                      {formatDuration(record.durationMinutes)}
                    </strong>

                    <span style={{
                      color: record.goalAchieved ? '#458c69' : '#a27639',
                      fontSize: '13px',
                      fontWeight: 600
                    }}>
                      {record.goalAchieved ? 'Goal achieved' : 'Goal not reached'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* FULL MONTH CALENDAR */}

          <div style={{ ...styles.card, marginBottom: '22px' }}>
            <h2 style={{
              fontSize: '19px',
              marginTop: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '9px'
            }}>
              <CalendarDays size={20} color="#8061c9" />
              Monthly Overview – {getMonthName(date)}
            </h2>

            <p style={{ color: '#827b91', fontSize: '13px' }}>
              Every day of the month is shown here. Days with saved sleep records are highlighted.
            </p>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              gap: '7px',
              marginTop: '20px'
            }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div
                  key={day}
                  style={{
                    textAlign: 'center',
                    color: '#827b91',
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '8px 0'
                  }}
                >
                  {day}
                </div>
              ))}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return <div key={`empty-${index}`} />
                }

                const record = monthlyRecordMap.get(day)
                const selected = day === date

                return (
                  <div
                    key={day}
                    title={
                      record
                        ? `${formatDuration(record.durationMinutes)} sleep`
                        : 'No sleep record'
                    }
                    style={{
                      minHeight: '65px',
                      borderRadius: '10px',
                      border: selected
                        ? '2px solid #8061c9'
                        : '1px solid #eeeaf5',
                      background: record
                        ? record.goalAchieved
                          ? '#eaf5ee'
                          : '#f1edfb'
                        : '#fff',
                      padding: '8px 3px',
                      textAlign: 'center',
                      boxSizing: 'border-box'
                    }}
                  >
                    <div style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: record ? '#624a9e' : '#827b91'
                    }}>
                      {Number(day.slice(-2))}
                    </div>

                    {record && (
                      <>
                        <div style={{
                          fontSize: '10px',
                          color: '#624a9e',
                          marginTop: '7px',
                          fontWeight: 600
                        }}>
                          {Math.floor(record.durationMinutes / 60)}h
                        </div>

                        <div style={{
                          fontSize: '9px',
                          color: record.goalAchieved ? '#458c69' : '#a27639',
                          marginTop: '2px'
                        }}>
                          {record.goalAchieved ? 'Goal ✓' : 'Logged'}
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>

            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '18px',
              marginTop: '18px',
              fontSize: '12px',
              color: '#827b91'
            }}>
              <span>
                <span style={{
                  display: 'inline-block',
                  width: '10px',
                  height: '10px',
                  background: '#eaf5ee',
                  borderRadius: '3px',
                  marginRight: '6px'
                }} />
                Goal achieved
              </span>

              <span>
                <span style={{
                  display: 'inline-block',
                  width: '10px',
                  height: '10px',
                  background: '#f1edfb',
                  borderRadius: '3px',
                  marginRight: '6px'
                }} />
                Sleep recorded
              </span>

              <span>
                <span style={{
                  display: 'inline-block',
                  width: '10px',
                  height: '10px',
                  background: '#fff',
                  border: '1px solid #ddd',
                  borderRadius: '3px',
                  marginRight: '6px'
                }} />
                No record
              </span>
            </div>
          </div>

          {/* MONTHLY SLEEP HISTORY */}

          <div style={styles.card}>
            <h2 style={{
              fontSize: '19px',
              marginTop: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '9px'
            }}>
              <TrendingUp size={20} color="#8061c9" />
              Monthly Sleep History – {getMonthName(date)}
            </h2>

            <p style={{ color: '#827b91', fontSize: '13px' }}>
              {monthlyHistory.length} sleep record(s) saved during this month.
            </p>

            {monthlyHistory.length === 0 ? (
              <div style={{
                textAlign: 'center',
                padding: '30px 10px',
                color: '#827b91'
              }}>
                <Moon size={35} color="#b7a8d9" />

                <p>No sleep records saved this month yet.</p>

                <p style={{ fontSize: '13px' }}>
                  Save your first sleep record to start tracking your progress.
                </p>
              </div>
            ) : (
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                {monthlyHistory.slice().reverse().map(record => (
                  <div
                    key={record.date}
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
                    <div>
                      <strong>{record.date}</strong>

                      <div style={{
                        color: '#827b91',
                        fontSize: '12px',
                        marginTop: '4px'
                      }}>
                        {formatTime(record.bedtime)} – {formatTime(record.wakeTime)}
                      </div>
                    </div>

                    <strong style={{ color: '#8061c9' }}>
                      {formatDuration(record.durationMinutes)}
                    </strong>

                    <span style={{
                      color: record.goalAchieved ? '#458c69' : '#a27639',
                      fontSize: '13px',
                      fontWeight: 600
                    }}>
                      {record.goalAchieved ? 'Goal achieved' : 'Goal not reached'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {savedRecord && (
            <p style={{
              color: '#827b91',
              fontSize: '12px',
              marginTop: '15px'
            }}>
              Last saved record: {savedRecord.date}
            </p>
          )}

        </>
      )}
    </div>
  )
}

export default Sleep

