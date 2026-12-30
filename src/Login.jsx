import { useRef, useState } from 'react'
import { supabase, createResetClient } from './supabaseClient'
import { JLC_PUBLIC_PAGE } from './jlcConfig'

// Same minimum as the Change Password screen.
const MIN_LENGTH = 8

const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#f0f4f8',
    padding: '60px 16px',
    fontFamily: "'Segoe UI', Arial, sans-serif",
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  card: {
    maxWidth: '440px',
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: '8px',
    boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#1a56a0',
    color: '#ffffff',
    padding: '28px 32px',
    textAlign: 'center',
  },
  headerTitle: {
    margin: '0 0 4px 0',
    fontSize: '20px',
    fontWeight: '700',
    color: '#e8eef6',
  },
  headerSub: {
    margin: 0,
    fontSize: '13px',
    opacity: 0.85,
  },
  body: {
    padding: '32px',
  },
  fieldGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    color: '#374151',
    marginBottom: '6px',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    fontSize: '14px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    boxSizing: 'border-box',
    color: '#111827',
    outline: 'none',
  },
  btn: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#1a56a0',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: '600',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    letterSpacing: '0.3px',
  },
  btnDisabled: {
    width: '100%',
    padding: '12px',
    backgroundColor: '#93afd4',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: '600',
    border: 'none',
    borderRadius: '6px',
    cursor: 'not-allowed',
    letterSpacing: '0.3px',
  },
  wrap: {
    maxWidth: '440px',
    width: '100%',
  },
  discreetLink: {
    textAlign: 'center',
    marginTop: '18px',
    fontSize: '12px',
  },
  error: {
    backgroundColor: '#fee2e2',
    border: '1px solid #fca5a5',
    borderRadius: '6px',
    padding: '10px 14px',
    fontSize: '13px',
    color: '#991b1b',
    marginBottom: '20px',
  },
  notice: {
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    borderRadius: '6px',
    padding: '10px 14px',
    fontSize: '13px',
    color: '#1e3a8a',
    marginBottom: '20px',
  },
  textBtn: {
    display: 'block',
    margin: '16px auto 0',
    background: 'none',
    border: 'none',
    padding: 0,
    color: '#1a56a0',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  },
}

function Login({ onNavigate }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  // 'signin' -> 'request' (ask for a code) -> 'reset' (enter the code and a new password)
  const [mode, setMode] = useState('signin')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  // Set once the code has been accepted. A code works only once, so if saving the new password
  // fails we reuse this instead of checking the code again.
  const verifiedClient = useRef(null)

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  function goTo(nextMode) {
    setMode(nextMode)
    setError(null)
    setPassword('')
    setCode('')
    setNewPassword('')
    setConfirmPassword('')
    verifiedClient.current = null
  }

  async function handleSendCode(e) {
    e.preventDefault()
    if (!email.trim()) { setError('Enter your email address.'); return }
    setLoading(true)
    setError(null)
    const { error } = await createResetClient().auth.resetPasswordForEmail(email.trim())
    setLoading(false)
    if (error) {
      // A server-side failure (usually the email not sending) comes back with no readable message.
      setError(error.status >= 500 || error.message === '{}'
        ? 'We could not send the email just now. Please try again later, or email cmoffice@franklinnh.gov.'
        : error.message)
      return
    }
    goTo('reset')
  }

  async function handleReset(e) {
    e.preventDefault()
    if (!code.trim() && !verifiedClient.current) { setError('Enter the code from the email.'); return }
    if (newPassword.length < MIN_LENGTH) { setError(`Your new password must be at least ${MIN_LENGTH} characters.`); return }
    if (newPassword !== confirmPassword) { setError('The new passwords do not match.'); return }
    setLoading(true)
    setError(null)

    if (!verifiedClient.current) {
      const client = createResetClient()
      const { error } = await client.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' })
      if (error) {
        setError('That code is wrong or has expired. Check the newest email, or send a new code.')
        setLoading(false)
        return
      }
      verifiedClient.current = client
    }

    const { error: updateError } = await verifiedClient.current.auth.updateUser({ password: newPassword })
    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }
    await verifiedClient.current.auth.signOut({ scope: 'local' })

    // Sign in normally with the new password, which takes them to their dashboard.
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password: newPassword })
    if (signInError) {
      goTo('signin')
      setError('Your password was changed. Please sign in with the new one.')
      setLoading(false)
    }
  }

  const title = mode === 'signin' ? 'Staff Login' : 'Reset Password'

  const submitButton = (label, busyLabel) => (
    <button type="submit" disabled={loading} style={loading ? styles.btnDisabled : styles.btn}>
      {loading ? busyLabel : label}
    </button>
  )

  const textButton = (label, nextMode) => (
    <button type="button" style={styles.textBtn} onClick={() => goTo(nextMode)} disabled={loading}>
      {label}
    </button>
  )

  const field = (id, label, props) => (
    <div style={styles.fieldGroup}>
      <label htmlFor={id} style={styles.label}>{label}</label>
      <input id={id} style={styles.input} {...props} />
    </div>
  )

  const emailField = field('login-email', 'Email Address', {
    type: 'email', autoComplete: 'username', value: email,
    onChange: e => setEmail(e.target.value), placeholder: 'you@franklinnh.gov',
  })

  return (
    <div style={styles.page}>
      <div style={styles.wrap}>
      <div style={styles.card}>
        <div style={styles.header}>
          <h1 style={styles.headerTitle}>{title}</h1>
          <p style={styles.headerSub}>City of Franklin, New Hampshire</p>
        </div>
        <div style={styles.body}>
          {error && <div style={styles.error}>{error}</div>}

          {mode === 'signin' && (
            <form onSubmit={handleLogin} noValidate>
              {emailField}
              {field('login-password', 'Password', {
                type: 'password', autoComplete: 'current-password', value: password,
                onChange: e => setPassword(e.target.value), placeholder: '••••••••',
              })}
              {submitButton('Sign In', 'Signing in...')}
              {textButton('Forgot password?', 'request')}
            </form>
          )}

          {mode === 'request' && (
            <form onSubmit={handleSendCode} noValidate>
              <div style={styles.notice}>Enter your work email and we will send you a code to set a new password.</div>
              {emailField}
              {submitButton('Email Me a Code', 'Sending...')}
              {textButton('Back to sign in', 'signin')}
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} noValidate>
              <div style={styles.notice}>If <b>{email.trim()}</b> has a staff account, a code is on its way. It can take a few minutes. Check your junk folder too.</div>
              {field('reset-code', 'Code from the email', {
                type: 'text', inputMode: 'numeric', autoComplete: 'one-time-code', value: code,
                onChange: e => setCode(e.target.value),
              })}
              {field('reset-new', 'New password', {
                type: 'password', autoComplete: 'new-password', value: newPassword,
                onChange: e => setNewPassword(e.target.value),
              })}
              {field('reset-confirm', 'New password again', {
                type: 'password', autoComplete: 'new-password', value: confirmPassword,
                onChange: e => setConfirmPassword(e.target.value),
              })}
              {submitButton('Save New Password', 'Saving...')}
              {textButton('Send a new code', 'request')}
              {textButton('Back to sign in', 'signin')}
            </form>
          )}
        </div>
      </div>
      <div style={styles.discreetLink}>
        <a
          href={`/?page=${JLC_PUBLIC_PAGE}`}
          style={{ color: '#6b7280' }}
          onClick={e => {
            if (!onNavigate) return
            e.preventDefault()
            onNavigate(JLC_PUBLIC_PAGE)
          }}
        >
          City employees: report a facility repair
        </a>
      </div>
      </div>
    </div>
  )
}

export default Login
