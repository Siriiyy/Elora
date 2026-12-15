
import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Plus,
  Trash2,
  Check,
  Clock,
  Sun,
  Sunset,
  Moon,
  Sunrise,
  Save,
  CalendarDays,
  Loader2
} from 'lucide-react'

type Category = 'Morning' | 'Afternoon' | 'Evening' | 'Night'

interface Habit {
  _id?: string
  name: string
  category: Category
  time: string
  completed: boolean
}

interface RoutineData {
  date: string
  wakeTime: string
  bedtime: string
  habits: Habit[]
}

const API = 'http://localhost:5000/api/routine'

const categories: Category[] = [
  'Morning',
  'Afternoon',
  'Evening',
  'Night'
]

const categoryIcons = {
  Morning: Sunrise,
  Afternoon: Sun,
  Evening: Sunset,
  Night: Moon
}

function getToday() {
  const now = new Date()
  const offset = now.getTimezoneOffset()
  return new Date(now.getTime() - offset * 60000)
    .toISOString()
    .split('T')[0]
}

function Routine() {
  const [date, setDate] = useState(getToday())
  const [wakeTime, setWakeTime] = useState('')
  const [bedtime, setBedtime] = useState('')
  const [habits, setHabits] = useState<Habit[]>([])

  const [habitName, setHabitName] = useState('')
  const [habitCategory, setHabitCategory] = useState<Category>('Morning')
  const [habitTime, setHabitTime] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const token = sessionStorage.getItem('token')

  // Load routine whenever selected date changes
  useEffect(() => {
    const fetchRoutine = async () => {
      setLoading(true)
      setError('')
      setSuccess('')

      try {
        const response = await axios.get(API, {
          params: { date },
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        setWakeTime(response.data.wakeTime || '')
        setBedtime(response.data.bedtime || '')
        setHabits(response.data.habits || [])
      } catch (err: any) {
        setError(
          err.response?.data?.message ||
          'Unable to load your routine.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchRoutine()
  }, [date])

  // Add a new habit
  const addHabit = () => {
    if (!habitName.trim()) {
      setError('Please enter a habit name.')
      return
    }

    const newHabit: Habit = {
      name: habitName.trim(),
      category: habitCategory,
      time: habitTime,
      completed: false
    }

    setHabits(current => [...current, newHabit])

    setHabitName('')
    setHabitTime('')
    setHabitCategory('Morning')
    setError('')
    setSuccess('')
  }

  // Mark habit as completed
  const toggleHabit = (index: number) => {
    setHabits(current =>
      current.map((habit, i) =>
        i === index
          ? { ...habit, completed: !habit.completed }
          : habit
      )
    )

    setSuccess('')
  }

  // Delete habit
  const deleteHabit = (index: number) => {
    setHabits(current =>
      current.filter((_, i) => i !== index)
    )

    setSuccess('')
  }

  // Save routine to MongoDB
  const saveRoutine = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await axios.put(
        API,
        {
          date,
          wakeTime,
          bedtime,
          habits
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      setSuccess('Your daily routine has been saved successfully! 💜')
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to save your routine.'
      )
    } finally {
      setSaving(false)
    }
  }

  const completedCount = habits.filter(
    habit => habit.completed
  ).length

  const progress = habits.length
    ? Math.round((completedCount / habits.length) * 100)
    : 0

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* HEADER */}
        <Link to="/" style={styles.back}>
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <header style={styles.header}>
          <div style={styles.headerIcon}>
            <CalendarDays size={30} />
          </div>

          <h1>My Daily Routine</h1>

          <p>
            Build healthy habits and make every day count.
          </p>
        </header>

        {/* DATE */}
        <section style={styles.card}>
          <label style={styles.label}>
            Select your date
          </label>

          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            style={styles.input}
          />
        </section>

        {loading ? (
          <div style={styles.loading}>
            <Loader2 size={25} />
            Loading your routine...
          </div>
        ) : (
          <form onSubmit={saveRoutine}>

            {/* SLEEP SCHEDULE */}
            <section style={styles.card}>
              <h2 style={styles.sectionTitle}>
                Your daily schedule
              </h2>

              <div style={styles.grid}>
                <div>
                  <label style={styles.label}>
                    <Sunrise size={16} /> Wake-up time
                  </label>

                  <input
                    type="time"
                    value={wakeTime}
                    onChange={e => setWakeTime(e.target.value)}
                    style={styles.input}
                  />
                </div>

                <div>
                  <label style={styles.label}>
                    <Moon size={16} /> Bedtime
                  </label>

                  <input
                    type="time"
                    value={bedtime}
                    onChange={e => setBedtime(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>
            </section>

            {/* ADD HABIT */}
            <section style={styles.card}>
              <h2 style={styles.sectionTitle}>
                Add a new habit
              </h2>

              <label style={styles.label}>
                Habit name
              </label>

              <input
                value={habitName}
                onChange={e => setHabitName(e.target.value)}
                placeholder="Example: Drink water, Exercise, Study..."
                style={styles.input}
              />

              <div style={styles.grid}>
                <div>
                  <label style={styles.label}>
                    Category
                  </label>

                  <select
                    value={habitCategory}
                    onChange={e =>
                      setHabitCategory(e.target.value as Category)
                    }
                    style={styles.input}
                  >
                    {categories.map(category => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={styles.label}>
                    <Clock size={15} /> Time
                  </label>

                  <input
                    type="time"
                    value={habitTime}
                    onChange={e => setHabitTime(e.target.value)}
                    style={styles.input}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={addHabit}
                style={styles.addButton}
              >
                <Plus size={18} />
                Add Habit
              </button>
            </section>

            {/* PROGRESS */}
            <section style={styles.card}>
              <div style={styles.progressHeader}>
                <div>
                  <h2 style={styles.sectionTitle}>
                    Today's progress
                  </h2>

                  <p style={styles.muted}>
                    {completedCount} of {habits.length} habits completed
                  </p>
                </div>

                <strong style={styles.percentage}>
                  {progress}%
                </strong>
              </div>

              <div style={styles.progressTrack}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${progress}%`
                  }}
                />
              </div>
            </section>

            {/* HABIT LIST */}
            <section style={styles.card}>
              <h2 style={styles.sectionTitle}>
                Your habits
              </h2>

              {habits.length === 0 ? (
                <div style={styles.empty}>
                  <CalendarDays size={35} />
                  <p>No habits added for this day yet.</p>
                  <span>Start by adding your first habit above!</span>
                </div>
              ) : (
                categories.map(category => {
                  const categoryHabits = habits
                    .map((habit, index) => ({ habit, index }))
                    .filter(item => item.habit.category === category)

                  if (!categoryHabits.length) return null

                  const Icon = categoryIcons[category]

                  return (
                    <div key={category} style={styles.category}>
                      <h3 style={styles.categoryTitle}>
                        <Icon size={19} />
                        {category}
                      </h3>

                      {categoryHabits.map(({ habit, index }) => (
                        <div
                          key={habit._id || index}
                          style={styles.habitRow}
                        >
                          <button
                            type="button"
                            onClick={() => toggleHabit(index)}
                            style={{
                              ...styles.checkButton,
                              ...(habit.completed
                                ? styles.checkedButton
                                : {})
                            }}
                            aria-label="Toggle habit completion"
                          >
                            {habit.completed && <Check size={17} />}
                          </button>

                          <div style={styles.habitInfo}>
                            <strong
                              style={{
                                textDecoration: habit.completed
                                  ? 'line-through'
                                  : 'none',
                                color: habit.completed
                                  ? '#999'
                                  : '#39334c'
                              }}
                            >
                              {habit.name}
                            </strong>

                            {habit.time && (
                              <span style={styles.habitTime}>
                                <Clock size={13} />
                                {habit.time}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteHabit(index)}
                            style={styles.deleteButton}
                            aria-label="Delete habit"
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )
                })
              )}
            </section>

            {/* MESSAGES */}
            {error && (
              <p style={styles.error}>{error}</p>
            )}

            {success && (
              <p style={styles.success}>{success}</p>
            )}

            {/* SAVE */}
            <button
              type="submit"
              disabled={saving}
              style={{
                ...styles.saveButton,
                opacity: saving ? 0.7 : 1
              }}
            >
              <Save size={19} />
              {saving ? 'Saving Routine...' : 'Save Daily Routine'}
            </button>

          </form>
        )}

      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: '#f7f5fc',
    padding: '30px 20px',
    fontFamily: 'Arial, sans-serif'
  },
  container: {
    maxWidth: '850px',
    margin: '0 auto'
  },
  back: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    color: '#8974e4',
    textDecoration: 'none',
    marginBottom: '25px'
  },
  header: {
    textAlign: 'center',
    marginBottom: '30px'
  },
  headerIcon: {
    display: 'inline-flex',
    padding: '15px',
    borderRadius: '50%',
    background: '#ebe6fc',
    color: '#8974e4'
  },
  card: {
    background: 'white',
    padding: '25px',
    borderRadius: '17px',
    marginBottom: '20px',
    boxShadow: '0 5px 25px rgba(80,60,130,0.05)'
  },
  sectionTitle: {
    fontSize: '19px',
    color: '#39334c',
    marginTop: 0,
    marginBottom: '18px'
  },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    fontSize: '14px',
    color: '#57516a',
    marginBottom: '8px'
  },
  input: {
    width: '100%',
    padding: '13px',
    border: '1px solid #e5e2ef',
    borderRadius: '9px',
    boxSizing: 'border-box',
    marginBottom: '18px',
    background: 'white',
    color: '#39334c'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '18px'
  },
  addButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    width: '100%',
    padding: '13px',
    border: 'none',
    borderRadius: '9px',
    background: '#eee9fc',
    color: '#8068d7',
    cursor: 'pointer',
    fontWeight: 600
  },
  progressHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  percentage: {
    fontSize: '27px',
    color: '#8974e4'
  },
  muted: {
    color: '#9691a4',
    fontSize: '13px'
  },
  progressTrack: {
    height: '10px',
    background: '#eeeaf5',
    borderRadius: '20px',
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #a18bea, #8068d7)',
    borderRadius: '20px',
    transition: 'width 0.3s'
  },
  empty: {
    textAlign: 'center',
    padding: '30px 10px',
    color: '#9991ad'
  },
  category: {
    marginTop: '22px'
  },
  categoryTitle: {
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    color: '#8974e4',
    fontSize: '16px',
    marginBottom: '13px'
  },
  habitRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '13px',
    padding: '15px 0',
    borderBottom: '1px solid #f0edf5'
  },
  checkButton: {
    width: '25px',
    height: '25px',
    border: '1.5px solid #cfc8e1',
    borderRadius: '8px',
    background: 'white',
    color: 'white',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    flexShrink: 0
  },
  checkedButton: {
    background: '#8974e4',
    borderColor: '#8974e4'
  },
  habitInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    flex: 1,
    fontSize: '14px'
  },
  habitTime: {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    color: '#9991ad',
    fontSize: '12px'
  },
  deleteButton: {
    border: 'none',
    background: 'transparent',
    color: '#c47b87',
    cursor: 'pointer',
    padding: '8px'
  },
  saveButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    width: '100%',
    padding: '16px',
    border: 'none',
    borderRadius: '10px',
    background: '#8974e4',
    color: 'white',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: 600
  },
  loading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    padding: '50px',
    color: '#8974e4'
  },
  error: {
    color: '#d44d5c',
    background: '#fff0f1',
    padding: '12px',
    borderRadius: '8px'
  },
  success: {
    color: '#27865a',
    background: '#edfaf2',
    padding: '12px',
    borderRadius: '8px'
  }
}

export default Routine
