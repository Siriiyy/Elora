
import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import axios from 'axios'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts'
import {
  BarChart3,
  BookOpen,
  Footprints,
  Flame,
  Moon,
  Target,
  TrendingUp,
  CalendarDays,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react'

const API = 'http://localhost:5000/api/analytics'

type Period = 'daily' | 'weekly' | 'monthly'

interface DailyData {
  date: string
  studyMinutes: number
  completedTasks: number
  totalTasks: number
  steps: number
  activityMinutes: number
  caloriesBurned: number
  sleepMinutes: number
  sleepGoalMinutes: number
  completedHabits: number
  totalHabits: number
}

interface AnalyticsData {
  period: Period
  startDate: string
  endDate: string

  totals: {
    studyMinutes: number
    completedTasks: number
    totalTasks: number
    steps: number
    activityMinutes: number
    caloriesBurned: number
    sleepMinutes: number
    completedHabits: number
    totalHabits: number
  }

  averages: {
    studyMinutesPerRecordedDay: number
    sleepMinutesPerRecordedNight: number
    stepsPerRecordedActivityDay: number
  }

  completion: {
    studyPercentage: number
    habitPercentage: number
    sleepGoalPercentage: number
  }

  recordedDays: {
    study: number
    activity: number
    sleep: number
    routine: number
  }

  sleepGoalsAchieved: number
  dailyData: DailyData[]
}

function getToday() {
  const date = new Date()
  const offset = date.getTimezoneOffset()

  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10)
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60

  if (hours === 0) return `${mins} min`
  if (mins === 0) return `${hours} hr`

  return `${hours} hr ${mins} min`
}

function shortDate(date: string) {
  const [, month, day] = date.split('-')

  return `${day}/${month}`
}

function formatPeriodDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }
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
  } as CSSProperties
}

function Analytics() {
  const [period, setPeriod] = useState<Period>('weekly')
  const [date, setDate] = useState(getToday())

  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const token = sessionStorage.getItem('token')

  const headers = {
    Authorization: `Bearer ${token}`
  }

  // ------------------------------------------
  // FETCH ANALYTICS FROM BACKEND
  // ------------------------------------------

  async function fetchAnalytics() {
    if (!token) {
      setError('Please log in again.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await axios.get(API, {
        params: {
          period,
          date
        },
        headers
      })

      setData(response.data)

    } catch (err: any) {
      console.error('Analytics loading error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to load your analytics. Please try again.'
      )

    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [period, date, token])

  // ------------------------------------------
  // CHART DATA
  // ------------------------------------------

  const chartData = useMemo(() => {
    if (!data) return []

    return data.dailyData.map(day => ({
      ...day,
      label: shortDate(day.date)
    }))
  }, [data])

  const hasStudyData = data?.totals.totalTasks
    ? true
    : false

  const hasActivityData = data?.recordedDays.activity
    ? true
    : false

  const hasSleepData = data?.recordedDays.sleep
    ? true
    : false

  const hasRoutineData = data?.recordedDays.routine
    ? true
    : false

  // ------------------------------------------
  // STAT CARD COMPONENT
  // ------------------------------------------

  function StatCard({
    icon,
    label,
    value,
    detail
  }: {
    icon: React.ReactNode
    label: string
    value: string
    detail: string
  }) {
    return (
      <div style={styles.card}>
        <div style={{
          color: '#8061c9',
          marginBottom: '13px'
        }}>
          {icon}
        </div>

        <div style={{
          color: '#827b91',
          fontSize: '13px'
        }}>
          {label}
        </div>

        <div style={{
          fontSize: '25px',
          fontWeight: 750,
          marginTop: '7px'
        }}>
          {value}
        </div>

        <div style={{
          color: '#9a93a7',
          fontSize: '12px',
          marginTop: '6px'
        }}>
          {detail}
        </div>
      </div>
    )
  }

  // ------------------------------------------
  // CHART CARD
  // ------------------------------------------

  function ChartCard({
    title,
    subtitle,
    children
  }: {
    title: string
    subtitle: string
    children: React.ReactNode
  }) {
    return (
      <div style={styles.card}>
        <h2 style={{
          fontSize: '17px',
          marginTop: 0,
          marginBottom: '6px'
        }}>
          {title}
        </h2>

        <p style={{
          fontSize: '12px',
          color: '#827b91',
          marginTop: 0,
          marginBottom: '18px'
        }}>
          {subtitle}
        </p>

        {children}
      </div>
    )
  }

  // ------------------------------------------
  // EMPTY CHART MESSAGE
  // ------------------------------------------

  function EmptyChart({ message }: { message: string }) {
    return (
      <div style={{
        height: '230px',
        display: 'grid',
        placeItems: 'center',
        textAlign: 'center',
        color: '#827b91',
        fontSize: '13px'
      }}>
        {message}
      </div>
    )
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
        gap: '15px',
        marginBottom: '26px'
      }}>
        <div>
          <div style={{
            color: '#8061c9',
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '1px',
            marginBottom: '7px'
          }}>
            ELORA / ANALYTICS
          </div>

          <h1 style={{
            margin: 0,
            fontSize: '29px'
          }}>
            Your Progress
          </h1>

          <p style={{
            color: '#827b91',
            marginTop: '8px',
            marginBottom: 0
          }}>
            Understand your habits, track your goals and celebrate your growth.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          disabled={loading}
          style={{
            background: '#8061c9',
            color: '#fff',
            border: 'none',
            borderRadius: '9px',
            padding: '11px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            opacity: loading ? 0.6 : 1
          }}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* FILTERS */}

      <div style={{
        ...styles.card,
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'end',
        gap: '20px',
        marginBottom: '22px'
      }}>
        <div style={{ flex: '1 1 200px' }}>
          <label style={styles.label}>
            <CalendarDays size={14} style={{ verticalAlign: 'middle' }} />
            {' '}Choose date
          </label>

          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            style={styles.input}
          />
        </div>

        <div style={{ flex: '2 1 280px' }}>
          <label style={styles.label}>Analytics period</label>

          <div style={{
            display: 'flex',
            gap: '7px',
            flexWrap: 'wrap'
          }}>
            {([
              ['daily', 'Daily'],
              ['weekly', 'Weekly'],
              ['monthly', 'Monthly']
            ] as [Period, string][]).map(([value, label]) => (
              <button
                key={value}
                onClick={() => setPeriod(value)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '9px',
                  border: period === value
                    ? '1px solid #8061c9'
                    : '1px solid #e5e0ed',
                  background: period === value
                    ? '#8061c9'
                    : '#fff',
                  color: period === value
                    ? '#fff'
                    : '#655e75',
                  cursor: 'pointer',
                  fontWeight: 600
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div style={{
          background: '#fff0f0',
          color: '#b33a45',
          padding: '14px',
          borderRadius: '10px',
          marginBottom: '20px'
        }}>
          <AlertCircle
            size={17}
            style={{ verticalAlign: 'middle', marginRight: '7px' }}
          />
          {error}
        </div>
      )}

      {loading ? (
        <div style={styles.card}>
          Loading your analytics...
        </div>
      ) : data && (
        <>

          {/* DATE RANGE */}

          <div style={{
            color: '#827b91',
            fontSize: '13px',
            marginBottom: '18px'
          }}>
            Showing data from <strong>{formatPeriodDate(data.startDate)}</strong>
            {' '}to <strong>{formatPeriodDate(data.endDate)}</strong>
          </div>

          {/* SUMMARY CARDS */}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            <StatCard
              icon={<BookOpen size={22} />}
              label="Study time"
              value={formatDuration(data.totals.studyMinutes)}
              detail={`${data.totals.completedTasks} of ${data.totals.totalTasks} tasks completed`}
            />

            <StatCard
              icon={<Footprints size={22} />}
              label="Total steps"
              value={data.totals.steps.toLocaleString('en-IN')}
              detail={`${data.recordedDays.activity} days with activity records`}
            />

            <StatCard
              icon={<Flame size={22} />}
              label="Estimated calories burned"
              value={`${Math.round(data.totals.caloriesBurned)} kcal`}
              detail={`${formatDuration(data.totals.activityMinutes)} of activity`}
            />

            <StatCard
              icon={<Moon size={22} />}
              label="Total sleep"
              value={formatDuration(data.totals.sleepMinutes)}
              detail={`${data.recordedDays.sleep} recorded nights`}
            />
          </div>

          {/* COMPLETION PROGRESS */}

          <div style={{
            ...styles.card,
            marginBottom: '22px'
          }}>
            <h2 style={{
              fontSize: '18px',
              marginTop: 0
            }}>
              Goal Completion
            </h2>

            {[
              {
                label: 'Study task completion',
                value: data.completion.studyPercentage,
                count: `${data.totals.completedTasks} / ${data.totals.totalTasks} tasks`
              },
              {
                label: 'Habit completion',
                value: data.completion.habitPercentage,
                count: `${data.totals.completedHabits} / ${data.totals.totalHabits} habits`
              },
              {
                label: 'Sleep goal achievement',
                value: data.completion.sleepGoalPercentage,
                count: `${data.sleepGoalsAchieved} / ${data.recordedDays.sleep} nights`
              }
            ].map((item, index) => (
              <div key={index} style={{ marginTop: '20px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '10px',
                  marginBottom: '8px',
                  fontSize: '13px',
                  flexWrap: 'wrap'
                }}>
                  <strong>{item.label}</strong>

                  <span style={{ color: '#8061c9', fontWeight: 700 }}>
                    {item.value}%
                  </span>
                </div>

                <div style={{
                  height: '10px',
                  borderRadius: '20px',
                  background: '#eeeaf5',
                  overflow: 'hidden'
                }}>
                  <div style={{
                    width: `${item.value}%`,
                    height: '100%',
                    background: '#8061c9',
                    borderRadius: '20px'
                  }} />
                </div>

                <div style={{
                  color: '#9a93a7',
                  fontSize: '11px',
                  marginTop: '6px'
                }}>
                  {item.count}
                </div>
              </div>
            ))}
          </div>

          {/* STUDY AND ACTIVITY CHARTS */}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '18px',
            marginBottom: '22px'
          }}>
            <ChartCard
              title="Study Progress"
              subtitle="Study minutes and completed tasks by date"
            >
              {hasStudyData ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      tick={{ fontSize: 11 }}
                    />

                    <Tooltip />
                    <Legend />

                    <Bar
                      dataKey="studyMinutes"
                      name="Study minutes"
                      fill="#8061c9"
                      radius={[5, 5, 0, 0]}
                    />

                    <Bar
                      dataKey="completedTasks"
                      name="Completed tasks"
                      fill="#b5a1e5"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="No study tasks recorded for this period." />
              )}
            </ChartCard>

            <ChartCard
              title="Daily Activity"
              subtitle="Steps recorded on each date"
            >
              {hasActivityData ? (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      tick={{ fontSize: 11 }}
                    />

                    <Tooltip />

                    <Bar
                      dataKey="steps"
                      name="Steps"
                      fill="#8eaf9b"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="No activity records for this period." />
              )}
            </ChartCard>
          </div>

          {/* SLEEP CHART */}

          <div style={{ marginBottom: '22px' }}>
            <ChartCard
              title="Sleep Pattern"
              subtitle="Compare recorded sleep duration with your sleep goal"
            >
              {hasSleepData ? (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={chartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={value => `${(value / 60).toFixed(0)}h`}
                    />

                    <Tooltip
                      formatter={(value: number | undefined, name: string | undefined) => [
                        formatDuration(Number(value) || 0),
                        name || ''
                      ]}
                    />

                    <Legend />

                    <Line
                      type="monotone"
                      dataKey="sleepMinutes"
                      name="Actual sleep"
                      stroke="#8061c9"
                      strokeWidth={3}
                      connectNulls={false}
                      dot={{ r: 4 }}
                    />

                    <Line
                      type="monotone"
                      dataKey="sleepGoalMinutes"
                      name="Sleep goal"
                      stroke="#d9a66c"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <EmptyChart message="No sleep records for this period." />
              )}
            </ChartCard>
          </div>

          {/* ROUTINE AND STUDY SUMMARY */}

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            marginBottom: '22px'
          }}>
            <div style={styles.card}>
              <Target size={22} color="#8061c9" />

              <h3 style={{ fontSize: '16px' }}>
                Routine consistency
              </h3>

              <strong style={{ fontSize: '25px' }}>
                {data.completion.habitPercentage}%
              </strong>

              <p style={{
                color: '#827b91',
                fontSize: '12px'
              }}>
                {data.totals.completedHabits} habits completed out of {data.totals.totalHabits}
              </p>

              <p style={{
                color: '#9a93a7',
                fontSize: '12px'
              }}>
                {data.recordedDays.routine} days with routine records
              </p>
            </div>

            <div style={styles.card}>
              <BookOpen size={22} color="#8061c9" />

              <h3 style={{ fontSize: '16px' }}>
                Average study time
              </h3>

              <strong style={{ fontSize: '25px' }}>
                {formatDuration(data.averages.studyMinutesPerRecordedDay)}
              </strong>

              <p style={{
                color: '#827b91',
                fontSize: '12px'
              }}>
                Per day with study tasks recorded
              </p>
            </div>

            <div style={styles.card}>
              <Moon size={22} color="#8061c9" />

              <h3 style={{ fontSize: '16px' }}>
                Average sleep
              </h3>

              <strong style={{ fontSize: '25px' }}>
                {formatDuration(data.averages.sleepMinutesPerRecordedNight)}
              </strong>

              <p style={{
                color: '#827b91',
                fontSize: '12px'
              }}>
                Per recorded night
              </p>
            </div>

            <div style={styles.card}>
              <TrendingUp size={22} color="#8061c9" />

              <h3 style={{ fontSize: '16px' }}>
                Average steps
              </h3>

              <strong style={{ fontSize: '25px' }}>
                {data.averages.stepsPerRecordedActivityDay.toLocaleString('en-IN')}
              </strong>

              <p style={{
                color: '#827b91',
                fontSize: '12px'
              }}>
                Per day with activity recorded
              </p>
            </div>
          </div>

          {/* DAILY BREAKDOWN TABLE */}

          <div style={styles.card}>
            <h2 style={{
              fontSize: '18px',
              marginTop: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '9px'
            }}>
              <BarChart3 size={20} color="#8061c9" />
              Daily Breakdown
            </h2>

            <p style={{
              color: '#827b91',
              fontSize: '13px'
            }}>
              Detailed records for the selected period.
            </p>

            <div style={{ overflowX: 'auto' }}>
              <table style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: '720px',
                fontSize: '13px'
              }}>
                <thead>
                  <tr style={{
                    textAlign: 'left',
                    color: '#827b91',
                    borderBottom: '1px solid #eeeaf5'
                  }}>
                    {[
                      'Date',
                      'Study',
                      'Steps',
                      'Activity',
                      'Sleep',
                      'Habits'
                    ].map(header => (
                      <th
                        key={header}
                        style={{ padding: '13px 10px' }}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {data.dailyData.map(day => (
                    <tr
                      key={day.date}
                      style={{
                        borderBottom: '1px solid #f0edf5'
                      }}
                    >
                      <td style={{ padding: '13px 10px', fontWeight: 600 }}>
                        {day.date}
                      </td>

                      <td style={{ padding: '13px 10px' }}>
                        {day.studyMinutes > 0
                          ? formatDuration(day.studyMinutes)
                          : '—'}
                      </td>

                      <td style={{ padding: '13px 10px' }}>
                        {day.steps > 0
                          ? day.steps.toLocaleString('en-IN')
                          : '—'}
                      </td>

                      <td style={{ padding: '13px 10px' }}>
                        {day.activityMinutes > 0
                          ? formatDuration(day.activityMinutes)
                          : '—'}
                      </td>

                      <td style={{ padding: '13px 10px' }}>
                        {day.sleepMinutes > 0
                          ? formatDuration(day.sleepMinutes)
                          : '—'}
                      </td>

                      <td style={{ padding: '13px 10px' }}>
                        {day.totalHabits > 0
                          ? `${day.completedHabits}/${day.totalHabits}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p style={{
              color: '#9a93a7',
              fontSize: '11px',
              marginTop: '15px'
            }}>
              A dash means no record was saved for that category on that date. It does not mean zero activity.
            </p>
          </div>

          {/* DATA COVERAGE */}

          {!hasStudyData && !hasActivityData && !hasSleepData && !hasRoutineData && (
            <div style={{
              ...styles.card,
              marginTop: '22px',
              textAlign: 'center',
              color: '#827b91'
            }}>
              <CalendarDays size={32} color="#b7a8d9" />

              <h3 style={{ color: '#29253a' }}>
                Your analytics journey starts here!
              </h3>

              <p style={{ fontSize: '13px', lineHeight: 1.7 }}>
                Start recording your routines, study tasks, activities and sleep.
                Your real progress will appear here automatically.
              </p>
            </div>
          )}

          <p style={{
            color: '#9a93a7',
            fontSize: '11px',
            textAlign: 'center',
            marginTop: '18px'
          }}>
            Analytics are calculated from records saved in your Elora account.
            Missing records are not treated as completed activities.
          </p>

        </>
      )}
    </div>
  )
}

export default Analytics

