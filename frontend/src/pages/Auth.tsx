
import { useState } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'

function Auth() {
  const navigate = useNavigate()

  const [isLogin, setIsLogin] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const endpoint = isLogin ? 'login' : 'register'

      const body = isLogin
        ? { email, password }
        : { name, email, password }

      const response = await axios.post(
        `http://localhost:5000/api/auth/${endpoint}`,
        body
      )

      if (isLogin) {
        sessionStorage.setItem('token', response.data.token)
        sessionStorage.setItem('eloraUser', JSON.stringify(response.data.user))
        navigate('/')
      } else {
        setSuccess('Account created successfully! Please log in.')
        setIsLogin(true)
        setPassword('')
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        'Unable to connect to Elora. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f7f5fc',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '20px'
    }}>
      <div style={{
        background: 'white',
        width: '100%',
        maxWidth: '430px',
        padding: '38px',
        borderRadius: '20px',
        boxShadow: '0 8px 35px rgba(80,60,130,0.08)'
      }}>
        <div style={{ textAlign: 'center' }}>
          <Sparkles color="#8974e4" size={30} />
          <h1 style={{ color: '#8974e4', marginTop: '10px' }}>Elora</h1>
          <p style={{ color: '#9291a1', marginTop: '8px' }}>
            Your personal wellness companion
          </p>
        </div>

        <div style={{
          display: 'flex',
          background: '#f5f2fb',
          padding: '5px',
          borderRadius: '10px',
          marginTop: '28px'
        }}>
          <button
            type="button"
            onClick={() => {
              setIsLogin(true)
              setError('')
              setSuccess('')
            }}
            style={{
              flex: 1,
              padding: '11px',
              border: 'none',
              borderRadius: '8px',
              background: isLogin ? 'white' : 'transparent',
              color: '#8974e4',
              cursor: 'pointer'
            }}
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => {
              setIsLogin(false)
              setError('')
              setSuccess('')
            }}
            style={{
              flex: 1,
              padding: '11px',
              border: 'none',
              borderRadius: '8px',
              background: !isLogin ? 'white' : 'transparent',
              color: '#8974e4',
              cursor: 'pointer'
            }}
          >
            Register
          </button>
        </div>

        <h2 style={{ marginTop: '25px', fontSize: '21px' }}>
          {isLogin ? 'Welcome back!' : 'Create your account'}
        </h2>

        <p style={{ color: '#9291a1', fontSize: '13px', marginTop: '7px' }}>
          {isLogin
            ? 'Log in to continue your wellness journey.'
            : 'Start your personal wellness journey with Elora.'}
        </p>

        {error && (
          <p style={{ color: '#d44d5c', marginTop: '15px', fontSize: '13px' }}>
            {error}
          </p>
        )}

        {success && (
          <p style={{ color: '#27865a', marginTop: '15px', fontSize: '13px' }}>
            {success}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <>
              <label style={{ display: 'block', marginTop: '20px' }}>Full name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Enter your name"
                required
                style={inputStyle}
              />
            </>
          )}

          <label style={{ display: 'block', marginTop: '20px' }}>Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
            style={inputStyle}
          />

          <label style={{ display: 'block', marginTop: '20px' }}>Password</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            minLength={8}
            required
            style={inputStyle}
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '14px',
              background: '#8974e4',
              color: 'white',
              border: 'none',
              borderRadius: '9px',
              marginTop: '25px',
              cursor: 'pointer',
              opacity: loading ? 0.6 : 1
            }}
          >
            {loading
              ? 'Please wait...'
              : isLogin ? 'Login to Elora' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '13px',
  marginTop: '8px',
  border: '1px solid #e5e2ef',
  borderRadius: '8px',
  boxSizing: 'border-box'
}

export default Auth
