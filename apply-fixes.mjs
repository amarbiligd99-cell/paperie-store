// Paperie: App.jsx-д 2 засвар хийнэ
//   1) QPay банкны холбоос утсан дээр апп-аа шууд нээдэг болгох
//   2) "Нууц үгээ мартсан уу?" зөв ажилладаг болгох (имэйл илгээх + шинэ нууц үг оруулах)
// Ажиллуулах:  node apply-fixes.mjs src/App.jsx
// Ямар нэг хэсэг олдохгүй бол ЮУГ Ч өөрчлөхгүй, зогсоно.
import fs from 'node:fs'

const file = process.argv[2] || 'src/App.jsx'
const raw = fs.readFileSync(file, 'utf8')
const crlf = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const fail = (msg) => {
  console.error('\n❌ ' + msg + '\nФайл өөрчлөгдөөгүй.')
  process.exit(1)
}

const replaceOnce = (name, oldStr, newStr) => {
  const n = s.split(oldStr).length - 1
  if (n !== 1) fail(`"${name}" хэсэг ${n} удаа олдлоо (1 удаа байх ёстой).`)
  s = s.replace(oldStr, () => newStr)
  console.log('✓ ' + name)
}

if (s.includes('handleResetRequest')) fail('Засвар өмнө нь хийгдсэн байна.')

// ---------- 1) БАНКНЫ ХОЛБООС ----------
{
  const re = /href=\{bank\.link\}\n(\s*)target="_blank"\n\s*rel="noreferrer"\n/
  if (!re.test(s)) fail('Банкны холбоосын (href={bank.link}) хэсэг олдсонгүй.')
  s = s.replace(re, (_m, indent) => `href={bank.link}\n${indent}rel="external"\n`)
  console.log('✓ Банкны холбоос (target="_blank" хасагдлаа)')
}

// ---------- 2) НУУЦ ҮГ СЭРГЭЭХ ----------
replaceOnce(
  'authNotice state',
  "  const [authLoading, setAuthLoading] = useState(false)\n",
  "  const [authLoading, setAuthLoading] = useState(false)\n  const [authNotice, setAuthNotice] = useState('')\n"
)

replaceOnce(
  'Auth listener',
  `supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null)
    })

    return () => subscription.unsubscribe()
  }, [])
`,
  `supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null)

      // Нууц үг сэргээх холбоосоор орж ирсэн үед шинэ нууц үгийн цонх нээх
      if (event === 'PASSWORD_RECOVERY') {
        setPassword('')
        setConfirmPassword('')
        setAuthError('')
        setAuthNotice('')
        setAuthMode('recovery')
        setIsAuthOpen(true)
      }
    })

    // Имэйлийн холбоосоор орж ирсэн эсэхийг URL-аас шалгах
    const hash = window.location.hash || ''

    if (hash.includes('type=recovery')) {
      setAuthMode('recovery')
      setIsAuthOpen(true)
    } else if (hash.includes('error_code=otp_expired')) {
      setAuthMode('reset')
      setAuthError(
        'Сэргээх холбоосын хугацаа дууссан байна. Дахин холбоос авна уу.'
      )
      setIsAuthOpen(true)
      window.history.replaceState(null, '', window.location.pathname)
    }

    return () => subscription.unsubscribe()
  }, [])
`
)

{
  const a = s.indexOf('  // НУУЦ ҮГ СЭРГЭЭХ\n  const handleForgotPassword')
  const b = s.indexOf('  // ГАРАХ\n')
  if (a < 0 || b < 0 || b < a) fail('handleForgotPassword хэсэг олдсонгүй.')
  const handlers = `  // НУУЦ ҮГ СЭРГЭЭХ ХОЛБООС ИЛГЭЭХ
  const handleResetRequest = async (e) => {
    e.preventDefault()
    setAuthError('')
    setAuthNotice('')

    if (!email.trim()) {
      setAuthError('Бүртгэлтэй имэйл хаягаа оруулна уу.')
      return
    }

    setAuthLoading(true)

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: window.location.origin,
      }
    )

    setAuthLoading(false)

    if (error) {
      const text = (error.message || '').toLowerCase()

      setAuthError(
        text.includes('rate limit') || error.status === 429
          ? 'Хэт олон удаа хүсэлт илгээлээ. Хэсэг хугацааны дараа дахин оролдоно уу.'
          : 'Холбоос илгээхэд алдаа гарлаа. Имэйл хаягаа шалгаад дахин оролдоно уу.'
      )
      return
    }

    setAuthNotice(
      'Нууц үг сэргээх холбоос имэйл рүү чинь илгээгдлээ. Имэйлээ (Spam хавтсыг оролцуулан) шалгаад холбоос дээр дарна уу.'
    )
  }

  // ШИНЭ НУУЦ ҮГ ХАДГАЛАХ (СЭРГЭЭХ ХОЛБООСООР ОРСОН ҮЕД)
  const handleUpdatePassword = async (e) => {
    e.preventDefault()
    setAuthError('')

    if (password.length < 6) {
      setAuthError('Нууц үг хамгийн багадаа 6 тэмдэгт байна.')
      return
    }

    if (password !== confirmPassword) {
      setAuthError('Нууц үг хоорондоо таарахгүй байна.')
      return
    }

    setAuthLoading(true)

    const { error } = await supabase.auth.updateUser({ password })

    setAuthLoading(false)

    if (error) {
      const text = (error.message || '').toLowerCase()

      setAuthError(
        text.includes('different from the old password')
          ? 'Шинэ нууц үг өмнөхөөсөө өөр байх ёстой.'
          : text.includes('session')
            ? 'Холбоосын хугацаа дууссан байна. Дахин холбоос авна уу.'
            : 'Нууц үг шинэчлэхэд алдаа гарлаа. Дахин оролдоно уу.'
      )
      return
    }

    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
    setShowConfirmPassword(false)
    setIsAuthOpen(false)
    setAuthMode('login')
    setCartToast({ message: 'Нууц үг амжилттай шинэчлэгдлээ.' })
    window.history.replaceState(null, '', window.location.pathname)
  }

`
  s = s.slice(0, a) + handlers + s.slice(b)
  console.log('✓ Нууц үг сэргээх функцүүд')
}

replaceOnce(
  'Forgot товч',
  `                    className="forgot-password"
                    onClick={handleForgotPassword}
`,
  `                    className="forgot-password"
                    onClick={() => {
                      setAuthMode('reset')
                      setAuthError('')
                      setAuthNotice('')
                    }}
`
)

replaceOnce(
  'Бүртгэл горим',
  `            ) : (
              <>
                <h2>Бүртгэл үүсгэх ♡</h2>`,
  `            ) : authMode === 'register' ? (
              <>
                <h2>Бүртгэл үүсгэх ♡</h2>`
)

replaceOnce(
  'Reset/Recovery цонх',
  `                    Нэвтрэх
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
      )}

      {/* CART SUCCESS TOAST */}`,
  `                    Нэвтрэх
                  </button>
                </p>
              </>
            ) : authMode === 'reset' ? (
              <>
                <h2>Нууц үг сэргээх</h2>

                <p className="auth-description">
                  Бүртгэлтэй имэйл хаягаа оруулбал нууц үг сэргээх
                  холбоос илгээнэ.
                </p>

                <form
                  onSubmit={handleResetRequest}
                  onInvalidCapture={handleInvalid}
                  onInputCapture={handleInput}
                >
                  <label>Имэйл хаяг</label>

                  <input
                    type="email"
                    placeholder="example@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />

                  {authError && (
                    <p className="auth-error">{authError}</p>
                  )}

                  {authNotice && (
                    <p className="auth-success">{authNotice}</p>
                  )}

                  <button
                    type="submit"
                    className="auth-submit"
                    disabled={authLoading}
                  >
                    {authLoading
                      ? 'Түр хүлээнэ үү...'
                      : authNotice
                        ? 'Дахин илгээх →'
                        : 'Холбоос илгээх →'}
                  </button>
                </form>

                <p className="auth-switch">
                  <button
                    onClick={() => {
                      setAuthMode('login')
                      setAuthError('')
                    }}
                  >
                    ← Нэвтрэх хэсэг рүү буцах
                  </button>
                </p>
              </>
            ) : (
              <>
                <h2>Шинэ нууц үг</h2>

                <p className="auth-description">
                  Шинэ нууц үгээ оруулаад хадгална уу.
                </p>

                <form
                  onSubmit={handleUpdatePassword}
                  onInvalidCapture={handleInvalid}
                  onInputCapture={handleInput}
                >
                  <label>Шинэ нууц үг</label>

                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    show={showPassword}
                    onToggle={() =>
                      setShowPassword((value) => !value)
                    }
                    placeholder="Шинэ нууц үгээ оруулна уу"
                  />

                  <label>Шинэ нууц үг давтах</label>

                  <PasswordInput
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    show={showConfirmPassword}
                    onToggle={() =>
                      setShowConfirmPassword((value) => !value)
                    }
                    placeholder="Шинэ нууц үгээ дахин оруулна уу"
                  />

                  {authError && (
                    <p className="auth-error">{authError}</p>
                  )}

                  <button
                    type="submit"
                    className="auth-submit"
                    disabled={authLoading}
                  >
                    {authLoading
                      ? 'Түр хүлээнэ үү...'
                      : 'Нууц үг хадгалах →'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* CART SUCCESS TOAST */}`
)

if (s.includes('handleForgotPassword')) fail('handleForgotPassword хаа нэгтээ үлдсэн байна.')

fs.writeFileSync(file + '.backup', raw)
fs.writeFileSync(file, crlf ? s.replace(/\n/g, '\r\n') : s)
console.log(`\n✅ Дууслаа. Хуучин файл: ${file}.backup`)
