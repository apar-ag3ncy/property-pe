// Run after npm run build. All requests and mutations use disposable demo data.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { access, mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))

export async function startDemo(t) {
  await access(path.join(root, '.next/BUILD_ID'))
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address()
  await new Promise((resolve) => probe.close(resolve))
  const origin = 'http://127.0.0.1:' + port
  const directory = await mkdtemp(path.join(tmpdir(), 'property-pe-demo-'))
  const server = spawn(
    process.execPath,
    [
      'node_modules/next/dist/bin/next',
      'start',
      '-p',
      String(port),
      '-H',
      '127.0.0.1',
    ],
    {
      cwd: root,
      stdio: 'ignore',
      env: {
        PATH: process.env.PATH,
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
        NEXT_PUBLIC_SITE_URL: origin,
        PROPERTY_PE_DATA_DIR: directory,
        PROPERTY_PE_DEMO: '1',
        PROPERTY_PE_PUBLIC_PREVIEW: '0',
        // Explicit blanks prevent Next from filling these from local .env files.
        VERCEL: '',
        VERCEL_ENV: '',
        CLOUDFLARE_ANALYTICS_TOKEN: '',
        CLOUDFLARE_ACCOUNT_ID: '',
        CLOUDFLARE_SITE_TAG: '',
        PROPERTY_PE_DEMO_PASSWORD: '',
        PROPERTY_PE_ADMIN_EMAIL: '',
        PROPERTY_PE_EDGE_TOKEN: '',
        SUPABASE_URL: '',
        SUPABASE_PUBLISHABLE_KEY: '',
        SUPABASE_ANON_KEY: '',
        SUPABASE_SECRET_KEY: '',
        SUPABASE_SERVICE_ROLE_KEY: '',
        NEXT_PUBLIC_SUPABASE_URL: '',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
      },
    },
  )
  const closed = once(server, 'close')
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null)
      server.kill('SIGTERM')
    await closed
    await rm(directory, { recursive: true, force: true })
  })

  // The first catalog read initializes the temporary SQLite database and login.
  const deadline = Date.now() + 30000
  while (server.exitCode === null && Date.now() < deadline) {
    const ready = await fetch(
      origin + '/api/public/properties/palm-court-1001',
      {
        redirect: 'error',
      },
    ).catch(() => null)
    if (ready?.ok) return { origin, directory }
    await sleep(150)
  }
  throw new Error('The isolated demo server did not start.')
}

export async function signIn(origin, directory) {
  const { username, password } = JSON.parse(
    await readFile(path.join(directory, 'demo-login'), 'utf8'),
  )
  const login = await fetch(origin + '/api/auth/login', {
    method: 'POST',
    redirect: 'error',
    headers: { origin, 'content-type': 'application/json' },
    body: JSON.stringify({ email: username, password }),
  })
  assert.equal(login.status, 200)
  return login.headers.get('set-cookie').split(';')[0]
}
