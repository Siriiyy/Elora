
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import axios from 'axios'
import {
  Bot,
  Send,
  Sparkles,
  User,
  Plus,
  MessageCircle,
  GraduationCap,
  Moon,
  Activity,
  CalendarCheck,
  LoaderCircle,
  Trash2
} from 'lucide-react'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const API = 'http://localhost:5000/api/ai/chat'

const suggestions = [
  {
    icon: <CalendarCheck size={17} />,
    text: 'Help me improve my daily routine.'
  },
  {
    icon: <GraduationCap size={17} />,
    text: 'Help me plan my study schedule.'
  },
  {
    icon: <Moon size={17} />,
    text: 'Analyse my sleep records.'
  },
  {
    icon: <Activity size={17} />,
    text: 'How can I improve my activity levels?'
  }
]

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f8f7fc',
    padding: '30px',
    color: '#29253a',
    fontFamily: 'Inter, sans-serif'
  } as CSSProperties,

  card: {
    background: '#fff',
    border: '1px solid #eeeaf5',
    borderRadius: '16px',
    boxShadow: '0 4px 15px rgba(50,30,80,0.035)'
  } as CSSProperties,

  button: {
    background: '#8061c9',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    padding: '12px 17px',
    fontWeight: 600,
    cursor: 'pointer'
  } as CSSProperties
}

function AI() {
  const token = sessionStorage.getItem('token')
  const user = sessionStorage.getItem('eloraUser')

  let userName = 'there'

  try {
    const parsedUser = user ? JSON.parse(user) : null
    userName = parsedUser?.name || 'there'
  } catch {
    userName = 'there'
  }

  const storageKey = `eloraAIChat_${userName}`

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem(storageKey)
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Keep conversation available when navigating within Elora
  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(messages))
  }, [messages, storageKey])

  // Scroll to the latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'end'
    })
  }, [messages, loading])

  // ------------------------------------------
  // SEND MESSAGE TO ELORA AI
  // ------------------------------------------

  async function sendMessage(text?: string) {
    const messageText = (text ?? input).trim()

    if (!messageText || loading) return

    if (!token) {
      setError('Your session has expired. Please log in again.')
      return
    }

    const userMessage: ChatMessage = {
      role: 'user',
      content: messageText
    }

    const updatedMessages = [...messages, userMessage]

    setMessages(updatedMessages)
    setInput('')
    setError('')
    setLoading(true)

    try {
      // Send the latest 11 messages plus the new message.
      const recentMessages = updatedMessages.slice(-12)

      const response = await axios.post(
        API,
        {
          messages: recentMessages.map(message => ({
            role: message.role,
            content: message.content
          }))
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response.data.reply
      }

      setMessages(previous => [
        ...previous,
        assistantMessage
      ])

    } catch (err: any) {
      console.error('Elora AI error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to connect to Elora AI. Please try again.'
      )

    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  // ------------------------------------------
  // ENTER TO SEND
  // SHIFT + ENTER FOR NEW LINE
  // ------------------------------------------

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  // ------------------------------------------
  // NEW CHAT
  // ------------------------------------------

  function newChat() {
    if (loading) return

    setMessages([])
    setInput('')
    setError('')
    sessionStorage.removeItem(storageKey)
  }

  // ------------------------------------------
  // MESSAGE CONTENT FORMATTER
  // ------------------------------------------

  function renderMessage(content: string) {
    return content.split('\n').map((line, index) => (
      <span key={index}>
        {line.split(/(\*\*.*?\*\*)/g).map((part, partIndex) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={partIndex}>
                {part.slice(2, -2)}
              </strong>
            )
          }

          return part
        })}
        {index < content.split('\n').length - 1 && <br />}
      </span>
    ))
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
        marginBottom: '24px'
      }}>
        <div>
          <div style={{
            color: '#8061c9',
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '1px',
            marginBottom: '7px'
          }}>
            ELORA / AI ASSISTANT
          </div>

          <h1 style={{
            fontSize: '29px',
            margin: 0
          }}>
            Elora AI
          </h1>

          <p style={{
            color: '#827b91',
            marginTop: '8px',
            marginBottom: 0
          }}>
            Your personal companion for productivity and wellbeing.
          </p>
        </div>

        <button
          onClick={newChat}
          disabled={loading}
          style={{
            ...styles.button,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            opacity: loading ? 0.5 : 1
          }}
        >
          <Plus size={17} />
          New Chat
        </button>
      </div>

      {/* CHAT WINDOW */}

      <div style={{
        ...styles.card,
        display: 'flex',
        flexDirection: 'column',
        height: 'min(720px, calc(100vh - 210px))',
        minHeight: '520px',
        overflow: 'hidden'
      }}>

        {/* CHAT HEADER */}

        <div style={{
          padding: '17px 21px',
          borderBottom: '1px solid #eeeaf5',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '13px',
            background: '#f0ebfb',
            color: '#8061c9',
            display: 'grid',
            placeItems: 'center'
          }}>
            <Bot size={23} />
          </div>

          <div style={{ flex: 1 }}>
            <strong>Elora AI</strong>

            <div style={{
              color: '#5a9b79',
              fontSize: '12px',
              marginTop: '3px'
            }}>
              <span style={{ marginRight: '5px' }}>●</span>
              Your personal AI assistant
            </div>
          </div>

          <Sparkles size={21} color="#8061c9" />
        </div>

        {/* MESSAGES AREA */}

        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '19px'
        }}>

          {/* WELCOME SCREEN */}

          {messages.length === 0 && (
            <div style={{
              maxWidth: '620px',
              width: '100%',
              margin: 'auto',
              textAlign: 'center',
              padding: '20px 0'
            }}>
              <div style={{
                width: '76px',
                height: '76px',
                borderRadius: '24px',
                background: '#f0ebfb',
                color: '#8061c9',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 20px'
              }}>
                <Sparkles size={37} />
              </div>

              <h2 style={{
                fontSize: '24px',
                marginBottom: '10px'
              }}>
                Hey {userName}! 💜
              </h2>

              <p style={{
                color: '#827b91',
                fontSize: '14px',
                lineHeight: 1.7,
                marginBottom: '26px'
              }}>
                I'm Elora, your personal AI assistant.
                Ask me about your routines, studies, sleep or activities.
                Let's make your everyday life a little more organised!
              </p>

              <div style={{
                textAlign: 'left',
                fontSize: '13px',
                fontWeight: 700,
                marginBottom: '12px'
              }}>
                Try asking me
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '10px'
              }}>
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => sendMessage(suggestion.text)}
                    style={{
                      border: '1px solid #e9e3f3',
                      background: '#fff',
                      borderRadius: '11px',
                      padding: '13px',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      color: '#65548e',
                      cursor: 'pointer',
                      fontSize: '13px'
                    }}
                  >
                    {suggestion.icon}
                    {suggestion.text}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* CHAT MESSAGES */}

          {messages.map((message, index) => {
            const isUser = message.role === 'user'

            return (
              <div
                key={index}
                style={{
                  display: 'flex',
                  justifyContent: isUser ? 'flex-end' : 'flex-start',
                  alignItems: 'flex-start',
                  gap: '10px'
                }}
              >
                {!isUser && (
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '11px',
                    background: '#f0ebfb',
                    color: '#8061c9',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0
                  }}>
                    <Bot size={19} />
                  </div>
                )}

                <div style={{
                  maxWidth: '78%',
                  padding: '13px 16px',
                  borderRadius: isUser
                    ? '15px 15px 3px 15px'
                    : '15px 15px 15px 3px',
                  background: isUser ? '#8061c9' : '#f6f3fb',
                  color: isUser ? '#fff' : '#383247',
                  fontSize: '14px',
                  lineHeight: 1.7,
                  overflowWrap: 'anywhere'
                }}>
                  {renderMessage(message.content)}
                </div>

                {isUser && (
                  <div style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '11px',
                    background: '#eeeaf5',
                    color: '#8061c9',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0
                  }}>
                    <User size={19} />
                  </div>
                )}
              </div>
            )
          })}

          {/* LOADING INDICATOR */}

          {loading && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '11px',
                background: '#f0ebfb',
                color: '#8061c9',
                display: 'grid',
                placeItems: 'center'
              }}>
                <Bot size={19} />
              </div>

              <div style={{
                background: '#f6f3fb',
                padding: '13px 16px',
                borderRadius: '12px',
                color: '#8061c9',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '9px'
              }}>
                <LoaderCircle size={16} />
                Elora is thinking...
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* ERROR MESSAGE */}

        {error && (
          <div style={{
            margin: '0 18px 10px',
            padding: '11px 13px',
            background: '#fff0f0',
            color: '#b33a45',
            borderRadius: '9px',
            fontSize: '13px'
          }}>
            {error}
          </div>
        )}

        {/* MESSAGE INPUT */}

        <div style={{
          padding: '16px 18px',
          borderTop: '1px solid #eeeaf5',
          background: '#fff'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'end',
            gap: '10px',
            background: '#faf9fc',
            border: '1px solid #e9e3f3',
            borderRadius: '13px',
            padding: '9px 10px'
          }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Elora anything..."
              rows={1}
              disabled={loading}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                resize: 'none',
                background: 'transparent',
                fontFamily: 'inherit',
                fontSize: '14px',
                padding: '8px',
                maxHeight: '110px',
                color: '#29253a'
              }}
            />

            <button
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              title="Send message"
              style={{
                ...styles.button,
                padding: '11px 13px',
                display: 'grid',
                placeItems: 'center',
                opacity: !input.trim() || loading ? 0.5 : 1
              }}
            >
              <Send size={18} />
            </button>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '10px',
            marginTop: '9px',
            color: '#9a93a7',
            fontSize: '11px'
          }}>
            <span>Enter to send · Shift + Enter for a new line</span>
            <span>Powered by Gemini</span>
          </div>
        </div>
      </div>

      {/* DISCLAIMER */}

      <p style={{
        textAlign: 'center',
        color: '#9a93a7',
        fontSize: '11px',
        marginTop: '14px'
      }}>
        Elora AI can make mistakes. Check important information before acting on it.
      </p>
    </div>
  )
}

export default AI

