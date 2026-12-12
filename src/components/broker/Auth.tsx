'use client'
import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react'
import { Feedback, request, message } from './client'
import './broker.css'

export default function Auth({
  reset = false,
  preview = false,
  allowUsername = false,
  allowRecovery = true,
}: {
  reset?: boolean
  preview?: boolean
  allowUsername?: boolean
  allowRecovery?: boolean
}) {
  const router = useRouter()
  const useUsername = allowUsername && !reset && !preview
  const [email, setEmail] = useState(''),
    [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false),
    [busy, setBusy] = useState(false)
  const [error, setError] = useState(''),
    [notice, setNotice] = useState('')
  const [demo, setDemo] = useState<{ email: string; password: string } | null>(
    null,
  )
  const [recovery, setRecovery] = useState<{
    accessToken: string
    refreshToken: string
  } | null>(null)
  useEffect(() => {
    if (preview) return
    if (reset) {
      function readRecoveryLink() {
        const hash = new URLSearchParams(location.hash.slice(1))
        const accessToken = hash.get('access_token'),
          refreshToken = hash.get('refresh_token')
        if (accessToken && refreshToken) {
          setRecovery({ accessToken, refreshToken })
          history.replaceState(null, '', location.pathname)
        } else if (hash.has('error')) {
          setError('This reset link has expired. Request a fresh link below.')
          history.replaceState(null, '', location.pathname)
        }
      }
      const frame = requestAnimationFrame(readRecoveryLink)
      return () => cancelAnimationFrame(frame)
    }
    let live = true
    request<{
      session: unknown
      demoLogin: { email: string; password: string } | null
    }>('/api/auth/session')
      .then((data) => {
        if (live) {
          if (data.session) router.replace('/dashboard')
          else setDemo(data.demoLogin)
        }
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [preview, reset, router])
  async function submit(e?: FormEvent, local = false) {
    e?.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (reset && !recovery) {
        await request('/api/auth/reset', 'POST', { email })
        setNotice(
          'If an account uses this email, a reset link will arrive in your inbox.',
        )
      } else if (reset && recovery) {
        await request('/api/auth/reset', 'PUT', { ...recovery, password })
        setRecovery(null)
        setPassword('')
        setNotice('Your new password is saved. Return to sign in.')
      } else {
        const credentials = local && demo ? demo : { email, password }
        await request('/api/auth/login', 'POST', credentials)
        router.replace('/dashboard')
        router.refresh()
      }
    } catch (err) {
      setError(message(err))
    } finally {
      setBusy(false)
    }
  }
  const title = reset
    ? recovery
      ? 'Choose a password'
      : 'Reset password'
    : 'Admin sign in'
  return (
    <main className="bk-root bk-auth">
      <header className="bk-header">
        <Link href="/" aria-label="Property Pe home">
          <Image
            width={680}
            height={599}
            sizes="55px"
            className="bk-logo"
            loading="eager"
            src="/brand/logo.png"
            alt="Property Pe"
          />
        </Link>
      </header>
      <div className="bk-auth-main">
        <Link className="bk-back" href={reset ? '/login' : '/'}>
          <ArrowLeft size={16} />
          {reset ? 'Back to sign in' : 'Browse properties'}
        </Link>
        <h1>{title}</h1>
        <p>
          {preview
            ? 'This site is showing sample listings. Admin sign-in becomes available when the agency connects its Supabase project.'
            : reset
              ? recovery
                ? 'Set a new password to access your workspace.'
                : 'Enter your account email to request a reset link.'
              : 'Manage your property cards and buyer enquiries.'}
        </p>
        {!preview && (
          <form className="bk-form" onSubmit={submit}>
            {!recovery && (
              <label>
                {useUsername ? 'Username or email' : 'Email address'}
                <input
                  type={useUsername ? 'text' : 'email'}
                  name={useUsername ? 'username' : 'email'}
                  autoComplete={useUsername ? 'username' : 'email'}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>
            )}
            {(!reset || recovery) && (
              <label>
                {recovery ? 'New password' : 'Password'}
                <span className="bk-password">
                  <input
                    type={visible ? 'text' : 'password'}
                    autoComplete={recovery ? 'new-password' : 'current-password'}
                    minLength={recovery ? 10 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    aria-label={visible ? 'Hide password' : 'Show password'}
                    onClick={() => setVisible(!visible)}
                  >
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </span>
              </label>
            )}
            {!reset && allowRecovery && (
              <Link className="bk-text-link" href="/forgot-password">
                Forgot password?
              </Link>
            )}
            <Feedback error={error} notice={notice} />
            <button className="bk-primary" disabled={busy}>
              {busy
                ? 'Please wait…'
                : reset
                  ? recovery
                    ? 'Save password'
                    : 'Request reset link'
                  : 'Sign in'}
              <ArrowRight size={17} />
            </button>
            {!reset && demo && (
              <button
                className="bk-secondary"
                type="button"
                disabled={busy}
                onClick={() => submit(undefined, true)}
              >
                <KeyRound size={16} />
                Open local demo workspace
              </button>
            )}
          </form>
        )}
      </div>
    </main>
  )
}
