import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './Auth.css'

function Auth({ onAuthenticated, onClose }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const clearMessages = () => {
    setError('')
    setMessage('')
  }

  const handleInvalid = (e) => {
    const field = e.target

    if (field.validity.valueMissing) {
      field.setCustomValidity('Энэ талбарыг заавал бөглөнө үү.')
    } else if (field.validity.typeMismatch) {
      field.setCustomValidity('Зөв имэйл хаяг оруулна уу.')
    } else if (field.validity.tooShort) {
      field.setCustomValidity(
        `Хамгийн багадаа ${field.minLength} тэмдэгт оруулна уу.`
      )
    } else {
      field.setCustomValidity('Оруулсан мэдээллээ шалгана уу.')
    }
  }

  const handleInput = (e) => {
    e.target.setCustomValidity('')
  }

  useEffect(() => {
    const hashString = window.location.hash || ''
    const isRecoveryHash = hashString.includes('type=recovery')

    if (isRecoveryHash) {
      setMode('updatePassword')
    }

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('updatePassword')
        clearMessages()
      }
    })

    return () => {
      authListener?.subscription?.unsubscribe()
    }
  }, [])

  const handleInvalid = (e) => {
    const field = e.target

    if (field.validity.valueMissing) {
      field.setCustomValidity('Энэ талбарыг заавал бөглөнө үү.')
    } else if (field.validity.typeMismatch) {
      field.setCustomValidity('Зөв имэйл хаяг оруулна уу.')
    } else if (field.validity.tooShort) {
      field.setCustomValidity(
        `Хамгийн багадаа ${field.minLength} тэмдэгт оруулна уу.`
      )
    } else {
      field.setCustomValidity('Оруулсан мэдээллээ шалгана уу.')
    }
  }

  const handleInput = (e) => {
    e.target.setCustomValidity('')
  }

  const translateAuthError = (rawMessage = '') => {
    const rateLimitMatch = rawMessage.match(/after\s+(\d+)\s+seconds/i)
    if (rateLimitMatch) {
      return `Аюулгүй байдлын үүднээс ${rateLimitMatch[1]} секундийн дараа дахин хүсэлт илгээнэ үү.`
    }

    const errorMessages = {
      'Invalid login credentials': 'Имэйл эсвэл нууц үг буруу байна.',
      'User already registered': 'Энэ имэйлээр бүртгэл үүссэн байна.',
      'Email not confirmed': 'Имэйл хаягаа эхлээд баталгаажуулна уу.',
      'Password should be at least 6 characters':
        'Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой.',
      'Invalid email': 'Имэйл хаягийн формат буруу байна.',
      'Signup requires a valid password': 'Зөв нууц үг оруулна уу.'
    }

    return (
      errorMessages[rawMessage] ||
      'Алдаа гарлаа. Мэдээллээ шалгаад дахин оролдоно уу.'
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearMessages()

    if (mode === 'reset') {
      if (!email.trim()) {
        setError('Нууц үг сэргээх имэйл хаягаа оруулна уу.')
        return
      }
    } else if (mode === 'updatePassword') {
      if (password.length < 6) {
        setError('Шинэ нууц үг хамгийн багадаа 6 тэмдэгт байна.')
        return
      }

      if (password !== confirmPassword) {
        setError('Шинэ нууц үг таарахгүй байна.')
        return
      }
    } else {
      if (!email.trim()) {
        setError('Имэйл хаягаа оруулна уу.')
        return
      }

      if (password.length < 6) {
        setError('Нууц үг хамгийн багадаа 6 тэмдэгт байна.')
        return
      }

      if (mode === 'register') {
        if (!name.trim()) {
          setError('Нэрээ оруулна уу.')
          return
        }

        if (password !== confirmPassword) {
          setError('Нууц үг таарахгүй байна.')
          return
        }
      }
    }

    setLoading(true)

    try {
      if (mode === 'reset') {
        const { error: resetError } =
          await supabase.auth.resetPasswordForEmail(email.trim(), {
            redirectTo: window.location.origin
          })

        if (resetError) throw resetError

        setMessage(
          `${email.trim()} хаяг руу нууц үг сэргээх холбоос илгээлээ. Имэйл болон Spam хавтасаа шалгана уу.`
        )
      }

      if (mode === 'updatePassword') {
        const { data, error: updateError } = await supabase.auth.updateUser({
          password
        })

        if (updateError) throw updateError

        setMessage(
          'Нууц үг амжилттай шинэчлэгдлээ. Та одоо шинэ нууц үгээрээ нэвтэрч болно.'
        )
        setPassword('')
        setConfirmPassword('')

        if (data?.user) {
          setTimeout(() => {
            setMode('login')
          }, 1200)
        }
      }

      if (mode === 'register') {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim()
            }
          }
        })

        if (signUpError) throw signUpError

        if (data?.session && data?.user) {
          onAuthenticated?.(data.user)
        } else {
          setMessage(
            'Бүртгэл амжилттай. Имэйл хаягаа шалгаж, бүртгэлээ баталгаажуулна уу.'
          )
        }
      }

      if (mode === 'login') {
        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password
          })

        if (signInError) throw signInError

        if (data?.user) {
          onAuthenticated?.(data.user)
        }
      }
    } catch (err) {
      console.error('Authentication error:', err)

      const errorMessages = {
        'Invalid login credentials':
          'Имэйл эсвэл нууц үг буруу байна.',
        'User already registered':
          'Энэ имэйлээр бүртгэл үүссэн байна.',
        'Email not confirmed':
          'Имэйл хаягаа эхлээд баталгаажуулна уу.',
        'Password should be at least 6 characters':
          'Нууц үг хамгийн багадаа 6 тэмдэгт байх ёстой.',
        'Invalid email':
          'Имэйл хаягийн формат буруу байна.',
        'Signup requires a valid password':
          'Зөв нууц үг оруулна уу.'
      }

      setError(
        errorMessages[err.message] ||
        'Алдаа гарлаа. Мэдээллээ шалгаад дахин оролдоно уу.'
      )
      setError(translateAuthError(err?.message))
    } finally {
      setLoading(false)
    }
  }

  const changeMode = (newMode) => {
    setMode(newMode)
    clearMessages()
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
  }

  return (
    <div className="auth-overlay">
      <div className="auth-card">
        <button
          className="auth-close"
          onClick={onClose}
          type="button"
          aria-label="Хаах"
        >
          ×
        </button>

        <div className="auth-brand">
          paperie<span>.</span>
        </div>

        <p className="auth-subtitle">YOUR LITTLE HAPPY PLACE</p>

        <div className="auth-decoration">♡</div>

        {mode === 'login' && (
          <>
            <h2>Тавтай морил!</h2>
            <p className="auth-description">
              Paperie дэлгүүртээ дахин зочилсонд баярлалаа.
            </p>
          </>
        )}

        {mode === 'register' && (
          <>
            <h2>Бүртгэл үүсгэх ♡</h2>
            <p className="auth-description">
              Өөрийн Paperie бүртгэлийг үүсгээрэй.
            </p>
          </>
        )}

        {mode === 'reset' && (
          <>
            <h2>Нууц үг сэргээх</h2>
            <p className="auth-description">
              Бүртгэлтэй имэйл хаягаа оруулбал сэргээх холбоос илгээнэ.
            </p>
          </>
        )}

        {mode === 'updatePassword' && (
          <>
            <h2>Шинэ нууц үг тохируулах</h2>
            <p className="auth-description">
              Өөрийн шинэ нууц үгийг оруулна уу.
            </p>
          </>
        )}

        <form
          onSubmit={handleSubmit}
          onInvalidCapture={handleInvalid}
          onInputCapture={handleInput}
        >
          {mode === 'register' && (
            <div className="auth-field">
              <label>Таны нэр</label>
              <input
                type="text"
                placeholder="Нэрээ оруулна уу"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
            </div>
          )}

          {mode !== 'updatePassword' && (
            <div className="auth-field">
              <label>Имэйл хаяг</label>
              <input
                type="email"
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          )}

          {mode !== 'reset' && (
            <div className="auth-field">
              <label>
                {mode === 'updatePassword' ? 'Шинэ нууц үг' : 'Нууц үг'}
              </label>
              <div className="auth-password-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Нууц үгээ оруулна уу"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={
                    mode === 'login' ? 'current-password' : 'new-password'
                  }
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Нууц үг нуух' : 'Нууц үг харах'}
                >
                  {showPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>
          )}

          {(mode === 'register' || mode === 'updatePassword') && (
            <div className="auth-field">
              <label>Нууц үг давтах</label>
              <div className="auth-password-wrap">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Нууц үгээ дахин оруулна уу"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Нууц үг нуух' : 'Нууц үг харах'
                  }
                >
                  {showConfirmPassword ? '🙈' : '👁'}
                </button>
              </div>
            </div>
          )}

          {mode === 'login' && (
            <div className="auth-forgot">
              <button type="button" onClick={() => changeMode('reset')}>
                Нууц үгээ мартсан уу?
              </button>
            </div>
          )}

          {error && <div className="auth-error">{error}</div>}

          {message && <div className="auth-success">{message}</div>}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? 'Түр хүлээнэ үү...'
              : mode === 'login'
                ? 'Нэвтрэх →'
                : mode === 'register'
                  ? 'Бүртгүүлэх →'
                  : mode === 'updatePassword'
                    ? 'Нууц үг хадгалах →'
                    : 'Сэргээх холбоос илгээх →'}
          </button>
        </form>

        {mode === 'login' && (
          <p className="auth-switch">
            Бүртгэлгүй юу?
            <button type="button" onClick={() => changeMode('register')}>
              Бүртгүүлэх
            </button>
          </p>
        )}

        {mode === 'register' && (
          <p className="auth-switch">
            Бүртгэлтэй юу?
            <button type="button" onClick={() => changeMode('login')}>
              Нэвтрэх
            </button>
          </p>
        )}

        {(mode === 'reset' || mode === 'updatePassword') && (
          <p className="auth-switch">
            <button type="button" onClick={() => changeMode('login')}>
              ← Нэвтрэх хэсэг рүү буцах
            </button>
          </p>
        )}

        <div className="auth-footer">Made with ♡ by Paperie</div>
      </div>
    </div>
  )
}

export default Auth