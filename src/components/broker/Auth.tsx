'use client'
import { useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ActionArrow } from '@/components/ui/action-arrow'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
} from 'lucide-react'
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
  const [finished, setFinished] = useState(false)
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
        setFinished(true)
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
  const title = finished
    ? 'Password updated'
    : reset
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
        <span className="bk-workspace-label">Agent workspace</span>
      </header>
      <div className="bk-auth-main">
        <Link className="bk-back" href={reset ? '/login' : '/'}>
          <ArrowLeft size={16} />
          {reset ? 'Back to sign in' : 'Browse properties'}
        </Link>
        <h1>{title}</h1>
        {finished ? (
          <>
            <p>{notice}</p>
            <Link href="/login" className="bk-primary">
              Sign in <ActionArrow />
            </Link>
          </>
        ) : (
          <p>
            {preview
              ? 'This site is showing sample listings. Admin sign-in becomes available when the agency connects its Supabase project.'
              : reset
                ? recovery
                  ? 'Set a new password to access your workspace.'
                  : 'Enter your account email to request a reset link.'
                : 'Manage your property cards and buyer enquiries.'}
          </p>
        )}
        {!preview && !finished && (
          <form
            className="bk-form"
            onSubmit={submit}
            aria-busy={busy}
            onChange={() => {
              if (error) setError('')
              if (notice) setNotice('')
            }}
          >
            {!recovery && (
              <label>
                {useUsername ? 'Username or email' : 'Email address'}
                <input
                  type={useUsername ? 'text' : 'email'}
                  name={useUsername ? 'username' : 'email'}
                  maxLength={254}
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
              <div className="bk-password-field">
                <label htmlFor="agent-password">
                  {recovery ? 'New password' : 'Password'}
                </label>
                <span className="bk-password">
                  <input
                    id="agent-password"
                    name="password"
                    type={visible ? 'text' : 'password'}
                    autoComplete={
                      recovery ? 'new-password' : 'current-password'
                    }
                    minLength={recovery ? 10 : 1}
                    maxLength={recovery ? 200 : 300}
                    aria-describedby={recovery ? 'password-hint' : undefined}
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
                {recovery && (
                  <small className="bk-hint" id="password-hint">
                    Use at least 10 characters.
                  </small>
                )}
              </div>
            )}
            {!reset && allowRecovery && (
              <Link className="bk-text-link" href="/forgot-password">
                Forgot password?
              </Link>
            )}
            <Feedback error={error} notice={notice} />
            <button className="bk-primary" disabled={busy} aria-busy={busy}>
              {busy
                ? 'Please wait…'
                : reset
                  ? recovery
                    ? 'Save password'
                    : 'Request reset link'
                  : 'Sign in'}
              {busy ? (
                <span className="action-arrow" aria-hidden="true">
                  <LoaderCircle size={17} className="bk-spin" />
                </span>
              ) : (
                <ActionArrow />
              )}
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
