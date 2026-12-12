import 'server-only'
import { cookies, headers } from 'next/headers'
import {
  createHash,
  randomBytes,
  scrypt,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import { readFileSync } from 'node:fs'
import { promisify } from 'node:util'
import path from 'node:path'
import { AppError, isDemo, isPublicPreview, login } from './validation'
import { cloud, localDb, localDir, one, limit } from './store'
import { demoUser, demoEmail } from './seed'
import { supabaseConfig } from './config'
import type { Session } from './types'
const cookieName = 'ppe_session'
const lifetime = 8 * 60 * 60
const derive = promisify(scrypt)
export function privateSignIn() {
  return !isDemo() && !!supabaseConfig().edgeToken
}
export function usernameEmail() {
  if (isDemo()) return demoEmail
  return login.shape.email.safeParse(process.env.PROPERTY_PE_ADMIN_EMAIL).data
}
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const loopback = (host: string | null) =>
  !!host && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)
export async function localRequest() {
  const h = await headers()
  return (
    loopback(h.get('host')) &&
    (!h.has('x-forwarded-host') || loopback(h.get('x-forwarded-host'))) &&
    !h.has('x-vercel-id')
  )
}
export async function getDemoLogin() {
  if (
    !isDemo() ||
    process.env.NODE_ENV === 'production' ||
    process.env.PROPERTY_PE_DEMO_PASSWORD ||
    !(await localRequest())
  )
    return null
  await localDb()
  return JSON.parse(
    readFileSync(path.join(localDir(), 'demo-login'), 'utf8'),
  ) as { email: string; password: string }
}
export async function sessionFor(userId: string): Promise<Session | null> {
  const profile = await one('profiles', { id: userId })
  if (!profile || !['broker', 'admin'].includes(String(profile.role)))
    return null
  return {
    userId,
    agencyId: String(profile.agencyId),
    email: String(profile.email || ''),
    name: String(profile.fullName || 'Agent'),
  }
}
export async function getSession(): Promise<Session | null> {
  if (isPublicPreview()) return null
  const token = (await cookies()).get(cookieName)?.value
  if (!token || !/^[\w-]{43}$/.test(token)) return null
  const digest = hash(token)
  if (isDemo()) {
    if (!(await localRequest())) return null
    const db = await localDb()
    return db
      .prepare('SELECT 1 FROM local_sessions WHERE token=? AND expires>?')
      .get(digest, Date.now())
      ? sessionFor(demoUser)
      : null
  }
  const { data, error } = await cloud()
    .from('broker_sessions')
    .select('user_id')
    .eq('token_hash', digest)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle()
  if (error) throw new AppError(503, 'Unable to load your session.')
  return data ? sessionFor(data.user_id) : null
}
export async function requireSession() {
  const session = await getSession()
  if (!session) throw new AppError(401, 'Sign in to your agent workspace.')
  return session
}

// Shared Supabase installations have their own Auth triggers and users. Keep
// Property Pe profiles, password verifiers and opaque sessions entirely separate.
async function isolatedUser(email: string, password: string) {
  const client = cloud()
  const account = await client
    .from('profiles')
    .select('id')
    .eq('email', email.toLowerCase())
    .maybeSingle()
  if (account.error) throw new AppError(503, 'Unable to check this account.')
  const id = account.data?.id
  const record = await client
    .from('pp_admin_passwords')
    .select('password_hash')
    .eq('user_id', id || '00000000-0000-0000-0000-000000000000')
    .maybeSingle()
  if (record.error) throw new AppError(503, 'Unable to check this account.')
  const [salt, stored] = String(record.data?.password_hash || '').split(':')
  const raw = (await derive(password, salt || '0'.repeat(32), 64)) as Buffer
  const expected = Buffer.from(stored || '0'.repeat(128), 'hex')
  if (
    expected.length !== raw.length ||
    !timingSafeEqual(raw, expected) ||
    !id ||
    !stored
  ) throw new AppError(401, 'Check your sign-in details.')
  return id as string
}

export async function signIn(email: string, password: string, req: Request) {
  await requestLimit(req, 'login', 12, 15 * 60, email.toLowerCase())
  const token = randomBytes(32).toString('base64url'),
    digest = hash(token),
    expires = Date.now() + lifetime * 1000
  let userId: string
  let session: Session | null = null
  if (isDemo()) {
    if (!(await localRequest()))
      throw new AppError(403, 'Open this local workspace on localhost.')
    const db = await localDb(),
      value = String(
        db
          .prepare("SELECT value FROM workspace_meta WHERE key='password'")
          .get()?.value,
      )
    const [salt, stored] = value.split(':')
    const raw = scryptSync(password, salt, 64)
    if (
      !timingSafeEqual(raw, Buffer.from(stored, 'hex')) ||
      email.toLowerCase() !== demoEmail
    )
      throw new AppError(401, 'Check your sign-in details.')
    userId = demoUser
    db.prepare('DELETE FROM local_sessions WHERE expires<=?').run(Date.now())
    db.prepare('INSERT INTO local_sessions(token,expires) VALUES (?,?)').run(
      digest,
      expires,
    )
  } else {
    if (privateSignIn()) {
      await requestLimit(req, 'private-login', 24, 15 * 60)
      userId = await isolatedUser(email, password)
    } else {
      const { data, error } = await cloud(true).auth.signInWithPassword({
        email,
        password,
      })
      if (error || !data.user)
        throw new AppError(401, 'Check your sign-in details.')
      userId = data.user.id
    }
    session = await sessionFor(userId)
    if (!session)
      throw new AppError(403, 'Ask your agency to add your agent profile.')
    const { error: storeError } = await cloud()
      .from('broker_sessions')
      .insert({
        token_hash: digest,
        user_id: userId,
        expires_at: new Date(expires).toISOString(),
      })
    if (storeError) throw new AppError(503, 'Unable to start a session.')
  }
  ;(await cookies()).set(cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: !isDemo() && process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: lifetime,
  })
  return session ?? sessionFor(userId)
}
export async function signOut() {
  const jar = await cookies(),
    token = jar.get(cookieName)?.value
  if (token) {
    if (isDemo())
      (await localDb())
        .prepare('DELETE FROM local_sessions WHERE token=?')
        .run(hash(token))
    else {
      const { error } = await cloud()
        .from('broker_sessions')
        .delete()
        .eq('token_hash', hash(token))
      if (error) throw new AppError(503, 'Please try signing out again.')
    }
  }
  jar.delete(cookieName)
}
export async function startReset(email: string, req: Request) {
  await requestLimit(req, 'reset', 4, 3600, email.toLowerCase())
  if (isDemo())
    throw new AppError(
      400,
      'Use the local demo sign-in details. Email recovery is available for connected agency accounts.',
    )
  const origin = process.env.NEXT_PUBLIC_SITE_URL
  if (!origin)
    throw new AppError(503, 'Set the public site URL to enable email recovery.')
  const { error } = await cloud(true).auth.resetPasswordForEmail(email, {
    redirectTo: new URL('/forgot-password', origin).href,
  })
  if (error)
    throw new AppError(503, 'Unable to request a reset email at the moment.')
}
export async function finishReset(
  accessToken: string,
  refreshToken: string,
  password: string,
) {
  if (isDemo())
    throw new AppError(
      400,
      'Password recovery requires a connected agency account.',
    )
  const client = cloud(true),
    auth = await client.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    })
  if (auth.error || !auth.data.user)
    throw new AppError(400, 'Your recovery link has expired.')
  const { error } = await client.auth.updateUser({ password })
  if (error) throw new AppError(400, 'The password could not be updated.')
  const revoked = await cloud()
    .from('broker_sessions')
    .delete()
    .eq('user_id', auth.data.user.id)
  if (revoked.error) throw new AppError(503, 'Unable to end existing sessions.')
}
export async function requestLimit(
  req: Request,
  scope: string,
  max: number,
  seconds: number,
  subject = '',
) {
  const edge = process.env.VERCEL
    ? req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip')
    : null
  await limit(
    scope + ':' + hash((edge || 'local') + '|' + subject).slice(0, 40),
    max,
    seconds,
  )
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get('origin')
  if (!origin) return
  let expected: string
  try {
    expected = process.env.NEXT_PUBLIC_SITE_URL
      ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin
      : new URL(req.url).origin
  } catch {
    throw new AppError(400, 'Invalid request origin.')
  }
  if (
    origin !== expected &&
    !(
      isDemo() &&
      loopback(new URL(req.url).host) &&
      loopback(new URL(origin).host) &&
      new URL(origin).port === new URL(req.url).port
    )
  )
    throw new AppError(403, 'This request must come from this website.')
}
