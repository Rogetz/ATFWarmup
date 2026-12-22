'use client'

import {Suspense, useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '../utils/supabase/client'

/***new code */
type AuthMode = 'login' | 'signup' | 'forgot'

function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [mode, setMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const urlError = searchParams.get('error')
    if (urlError) setError(urlError)
  }, [searchParams])

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode)
    setError(null)
    setMessage(null)
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }

    if (mode !== 'forgot' && !password.trim()) {
      setError('Please enter both your email and password.')
      return
    }

    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()

      if (mode === 'forgot') {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim())

        if (resetError) {
          setError(resetError.message)
          setLoading(false)
          return
        }

        setMessage('Password reset link sent! Check your email inbox.')
        setEmail('')
      } else if (mode === 'signup') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        })

        if (signUpError) {
          if (signUpError.message.toLowerCase().includes('already registered')) {
            setError('An account with this email already exists. Please log in instead.')
          } else {
            setError(signUpError.message)
          }
          setLoading(false)
          return
        }

        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setError('An account with this email already exists. Please log in instead.')
          setLoading(false)
          return
        }

        setMessage('Success! Check your email for a confirmation link to activate your account.')
        setEmail('')
        setPassword('')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (signInError) {
          if (signInError.message.toLowerCase().includes('email not confirmed')) {
            setError('Please verify your email address using the link sent to your inbox first.')
          } else if (signInError.message.toLowerCase().includes('invalid login credentials')) {
            setError('Incorrect email or password. Please try again.')
          } else {
            setError(signInError.message)
          }
          setLoading(false)
          return
        }

        router.push('/')
        router.refresh()
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected error connecting to Supabase.'
      setError(`Connection error: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  const getHeading = () => {
    if (mode === 'signup') return 'Create an Account'
    if (mode === 'forgot') return 'Reset Your Password'
    return 'Welcome Back'
  }

  const getSubtitle = () => {
    if (mode === 'signup') return 'Sign up to manage your personal todo list.'
    if (mode === 'forgot') return "Enter your email and we'll send you a reset link."
    return 'Log in to access your todos.'
  }

  const getButtonText = () => {
    if (loading) return 'Please wait...'
    if (mode === 'signup') return 'Sign Up'
    if (mode === 'forgot') return 'Send Reset Link'
    return 'Log In'
  }

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '400px',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
        padding: '28px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#111827', margin: '0 0 6px 0' }}>
        <span className="text-white px-3 py-2 mr-4 bg-green-100 rounded-lg">SIHA</span>
        {getHeading()}
      </h1>
      <p style={{ fontSize: '14px', color: '#6b7280', margin: '0 0 20px 0' }}>
        {getSubtitle()}
      </p>

      {error && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: '14px',
          }}
        >
          {error}
        </div>
      )}

      {message && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: '14px',
          }}
        >
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '14px',
              color: '#111827',
            }}
          />
        </div>

        {mode !== 'forgot' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '14px', fontWeight: 500, color: '#374151' }}>
                Password
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#059669',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                padding: '10px 12px',
                fontSize: '14px',
                color: '#111827',
              }}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            backgroundColor: loading ? '#6ee7b7' : '#059669',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: '14px',
            padding: '10px',
            borderRadius: '8px',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {getButtonText()}
        </button>
      </form>

      <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: '#4b5563' }}>
        {mode === 'forgot' ? (
          <>
            Remembered your password?{' '}
            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                background: 'none',
                border: 'none',
                color: '#059669',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0,
                fontSize: '14px',
              }}
            >
              Back to Log In
            </button>
          </>
        ) : (
          <>
            {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'signup' ? 'login' : 'signup')}
              style={{
                background: 'none',
                border: 'none',
                color: '#059669',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
                padding: 0,
                fontSize: '14px',
              }}
            >
              {mode === 'signup' ? 'Log In' : 'Sign Up'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#f3f4f6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <Suspense fallback={<div style={{ color: '#6b7280', fontSize: '14px' }}>Loading...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  )
}
/****end of new code */


/*function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [isSignUp, setIsSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const urlError = searchParams.get('error')
    if (urlError) setError(urlError)
  }, [searchParams])

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email and password.')
      return
    }

    if (isSignUp && password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    setLoading(true)

    try {
      const supabase = createClient()
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        })

        if (signUpError) {
          if (signUpError.message.toLowerCase().includes('already registered')) {
            setError('An account with this email already exists. Please log in instead.')
          } else {
            setError(signUpError.message)
          }
          setLoading(false)
          return
        }

        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setError('An account with this email already exists. Please log in instead.')
          setLoading(false)
          return
        }

        setMessage('Success! Check your email for a confirmation link to activate your account.')
        setEmail('')
        setPassword('')
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (signInError) {
          if (signInError.message.toLowerCase().includes('email not confirmed')) {
            setError('Please verify your email address using the link sent to your inbox first.')
          } else if (signInError.message.toLowerCase().includes('invalid login credentials')) {
            setError('Incorrect email or password. Please try again.')
          } else {
            setError(signInError.message)
          }
          setLoading(false)
          return
        }

        router.push('/')
        router.refresh()
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected error connecting to Supabase.'
      setError(`Connection error: ${msg}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        width: '100%',
        maxWidth: '400px',
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
        padding: '28px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#111827', margin: '0 0 6px 0' }}>
        <span className="text-white px-3 py-2 mr-4 bg-green-100 rounded-lg">SIHA</span>
        {isSignUp ? 'Create an Account' : 'Welcome Back'}
      </h1>
      <p style={{ fontSize: '14px', color: '#6b7280', margin: '0 0 20px 0' }}>
        {isSignUp ? 'Sign up to manage your personal todo list.' : 'Log in to access your todos.'}
      </p>

      {message && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#065f46',
            fontSize: '14px',
          }}
        >
          {message}
        </div>
      )}
      
      {error && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px',
            borderRadius: '8px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            fontSize: '14px',
          }}
        >
          {error}
        </div>
      )}



      <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '14px',
              color: '#111827',
            }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: 500, color: '#374151', marginBottom: '6px' }}>
            Password
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '14px',
              color: '#111827',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            backgroundColor: loading ? '#6ee7b7' : '#059669',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: '14px',
            padding: '10px',
            borderRadius: '8px',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Please wait...' : isSignUp ? 'Sign Up' : 'Log In'}
        </button>
      </form>

      <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: '#4b5563' }}>
        {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
        <button
          type="button"
          onClick={() => {
            setIsSignUp(!isSignUp)
            setError(null)
            setMessage(null)
          }}
          style={{
            background: 'none',
            border: 'none',
            color: '#059669',
            fontWeight: 600,
            cursor: 'pointer',
            textDecoration: 'underline',
            padding: 0,
            fontSize: '14px',
          }}
        >
          {isSignUp ? 'Log In' : 'Sign Up'}
        </button>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#f3f4f6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <Suspense fallback={<div style={{ color: '#6b7280', fontSize: '14px' }}>Loading...</div>}>
        <LoginForm />
      </Suspense>
    </main>
  )
}*/
