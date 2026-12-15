
import { useEffect, useState } from 'react'
import axios from 'axios'
import { UserRound, Save, Target, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

function Profile() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [age, setAge] = useState('')
  const [height, setHeight] = useState('')
  const [weight, setWeight] = useState('')
  const [goals, setGoals] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const API = 'http://localhost:5000/api/profile'

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = sessionStorage.getItem('token')

        const response = await axios.get(API, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })

        const user = response.data

        setName(user.name || '')
        setEmail(user.email || '')
        setAge(user.age?.toString() || '')
        setHeight(user.height?.toString() || '')
        setWeight(user.weight?.toString() || '')
        setGoals(user.goals?.join(', ') || '')
      } catch (err: any) {
        setError(err.response?.data?.message || 'Unable to load profile.')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSaving(true)

    try {
      const token = sessionStorage.getItem('token')

      const response = await axios.put(
        API,
        {
          name,
          age: age ? Number(age) : undefined,
          height: height ? Number(height) : undefined,
          weight: weight ? Number(weight) : undefined,
          goals: goals
            .split(',')
            .map(goal => goal.trim())
            .filter(Boolean)
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const updatedUser = response.data.user

      sessionStorage.setItem('eloraUser', JSON.stringify(updatedUser))

      setSuccess('Your profile has been updated successfully! 💜')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to save profile.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div style={{ padding: '40px' }}>Loading your profile...</div>
  }

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        <Link to="/" style={styles.back}>
          <ArrowLeft size={18} /> Back to Dashboard
        </Link>

        <div style={styles.header}>
          <div style={styles.icon}>
            <UserRound size={30} />
          </div>

          <h1>My Profile</h1>
          <p>Get to know yourself and personalise your wellness journey.</p>
        </div>

        <form onSubmit={handleSave} style={styles.card}>

          <h2>Personal information</h2>

          <label>Full name</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Enter your full name"
            required
            style={styles.input}
          />

          <label>Email address</label>
          <input
            value={email}
            readOnly
            style={{ ...styles.input, background: '#f5f3fa' }}
          />

          <div style={styles.grid}>
            <div>
              <label>Age</label>
              <input
                type="number"
                min="1"
                max="120"
                value={age}
                onChange={e => setAge(e.target.value)}
                placeholder="Age"
                style={styles.input}
              />
            </div>

            <div>
              <label>Height (cm)</label>
              <input
                type="number"
                min="30"
                max="300"
                value={height}
                onChange={e => setHeight(e.target.value)}
                placeholder="Height"
                style={styles.input}
              />
            </div>

            <div>
              <label>Weight (kg)</label>
              <input
                type="number"
                min="1"
                max="500"
                step="0.1"
                value={weight}
                onChange={e => setWeight(e.target.value)}
                placeholder="Weight"
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.goalHeading}>
            <Target size={20} color="#8974e4" />
            <h2>My personal goals</h2>
          </div>

          <label>Your goals</label>
          <textarea
            value={goals}
            onChange={e => setGoals(e.target.value)}
            placeholder="Example: Stay fit, Drink more water, Improve sleep"
            rows={4}
            style={styles.textarea}
          />

          <p style={styles.hint}>
            Separate multiple goals using commas.
          </p>

          {error && <p style={styles.error}>{error}</p>}
          {success && <p style={styles.success}>{success}</p>}

          <button type="submit" disabled={saving} style={styles.button}>
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>

        </form>
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background: '#f7f5fc',
    padding: '35px 20px',
    fontFamily: 'Arial, sans-serif'
  },
  container: {
    maxWidth: '700px',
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
  icon: {
    display: 'inline-flex',
    padding: '15px',
    borderRadius: '50%',
    background: '#ebe6fc',
    color: '#8974e4'
  },
  card: {
    background: 'white',
    padding: '30px',
    borderRadius: '18px',
    boxShadow: '0 8px 30px rgba(80,60,130,0.06)'
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    gap: '15px',
    marginTop: '20px'
  },
  goalHeading: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginTop: '30px'
  },
  input: {
    width: '100%',
    padding: '13px',
    marginTop: '8px',
    marginBottom: '18px',
    border: '1px solid #e5e2ef',
    borderRadius: '8px',
    boxSizing: 'border-box'
  },
  textarea: {
    width: '100%',
    padding: '13px',
    marginTop: '8px',
    border: '1px solid #e5e2ef',
    borderRadius: '8px',
    boxSizing: 'border-box',
    resize: 'vertical'
  },
  hint: {
    color: '#9291a1',
    fontSize: '12px'
  },
  button: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '10px',
    width: '100%',
    padding: '14px',
    marginTop: '25px',
    border: 'none',
    borderRadius: '9px',
    background: '#8974e4',
    color: 'white',
    cursor: 'pointer',
    fontSize: '15px'
  },
  error: {
    color: '#d44d5c',
    fontSize: '13px'
  },
  success: {
    color: '#27865a',
    fontSize: '13px'
  }
}

export default Profile
