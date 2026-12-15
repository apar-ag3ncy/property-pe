// Run against a production build. Both servers and every credential are local fixtures.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import sharp from 'sharp'

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return 'http://127.0.0.1:' + server.address().port
}

async function startApp(t, supabase) {
  const probe = createServer()
  const origin = await listen(probe)
  await new Promise((resolve) => probe.close(resolve))
  const directory = await mkdtemp(path.join(tmpdir(), 'property-pe-cache-'))
  const app = spawn(process.execPath, [
    'node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', new URL(origin).port,
  ], {
    cwd: new URL('../', import.meta.url),
    stdio: ['ignore', 'ignore', 'inherit'],
    env: {
      PATH: process.env.PATH, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
      PROPERTY_PE_DATA_DIR: directory, PROPERTY_PE_DEMO: '0', PROPERTY_PE_PUBLIC_PREVIEW: '0',
      VERCEL: '', VERCEL_ENV: '', NEXT_PUBLIC_SITE_URL: origin,
      SUPABASE_URL: supabase, SUPABASE_PUBLISHABLE_KEY: 'mock-key',
      PROPERTY_PE_EDGE_TOKEN: randomUUID(), SUPABASE_SERVICE_ROLE_KEY: '', SUPABASE_SECRET_KEY: '',
    },
  })
  const closed = once(app, 'close')
  t.after(async () => {
    app.kill('SIGTERM')
    await closed
    await rm(directory, { recursive: true, force: true })
  })
  const deadline = Date.now() + 30000
  while (app.exitCode === null && Date.now() < deadline) {
    const ready = await fetch(origin + '/api/auth/session', { redirect: 'error' }).catch(() => null)
    if (ready?.ok) return origin
    await sleep(100)
  }
  throw new Error('Unable to start Next.js. Run npm run build first.')
}

test('published pages reuse one catalog and invalidate it immediately on unpublish', async (t) => {
  const id = randomUUID(), agency = randomUUID(), user = randomUUID(), image = randomUUID()
  const token = randomBytes(32).toString('base64url')
  const cookie = 'ppe_session=' + token
  const home = {
    id, agency_id: agency, slug: 'known', title: 'Cache Test Residence',
    listing_type: 'rent', availability_status: 'rented', publication_status: 'published',
    city: 'Mumbai', price_display_type: 'on-request', price: 987654321,
    lease_end_date: '2032-02-29', card_theme: 'classic', card_version: 'v1',
  }
  const tables = {
    properties: [home, { ...home, id: randomUUID(), slug: 'secret-draft', title: 'Private Draft', publication_status: 'draft' }],
    property_media: [{
      id: image, property_id: id, agency_id: agency, kind: 'image',
      storage_path: [agency, id, 'images', image + '.jpg'].join('/'),
      name: 'cover.jpg', content_type: 'image/jpeg',
    }],
    agencies: [{ id: agency, name: 'Test agency' }],
    pp_property_view_counts: [{ id, view_count: 5 }],
    profiles: [{ id: user, agency_id: agency, role: 'admin' }],
    broker_sessions: [{ token_hash: createHash('sha256').update(token).digest('hex'), user_id: user }],
  }
  const jpeg = await sharp({
    create: { width: 800, height: 600, channels: 3, background: '#3c5c79' },
  }).jpeg().toBuffer()
  let propertyReads = 0, downloads = 0
  const gateway = createServer(async (req, res) => {
    const { pathname, searchParams } = new URL(req.url, 'http://127.0.0.1')
    if (pathname.includes('/storage/v1/object/')) {
      downloads++
      res.setHeader('Content-Type', 'image/jpeg')
      return res.end(jpeg)
    }
    const table = pathname.split('/').at(-1)
    if (!Object.hasOwn(tables, table)) return res.writeHead(404).end()
    const matches = tables[table].filter((row) => {
      for (const [key, value] of searchParams) {
        if (value.startsWith('eq.') && row[key] !== value.slice(3)) return false
        if (value.startsWith('in.(') && !value.slice(4, -1).split(',').includes(row[key])) return false
      }
      return true
    })
    if (table === 'properties' && req.method === 'GET') propertyReads++
    if (table === 'properties' && req.method === 'PATCH') {
      let body = ''
      for await (const chunk of req) body += chunk
      for (const row of matches) Object.assign(row, JSON.parse(body))
    }
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(matches))
  })
  const supabase = await listen(gateway)
  t.after(() => gateway.close())
  const origin = await startApp(t, supabase)
  async function request(route, status = 200, options = {}) {
    const response = await fetch(origin + route, { redirect: 'error', ...options })
    assert.equal(response.status, status, route)
    if (response.ok) assert.match(response.headers.get('cache-control') ?? '', /no-store/, route)
    return response.text()
  }

  for (const route of ['/', '/saved', '/p/known']) {
    const html = await request(route)
    assert.match(html, /Cache Test Residence/, route)
    if (route !== '/saved') {
      const cover = html.match(/<img\b[^>]*class="property-photo"[^>]*>/)?.[0] ?? ''
      assert.match(cover, /fetchPriority="high"/i, route)
      assert.ok(cover.includes('/api/media/' + image + '?listing=' + id + '&amp;w=750 750w'), route)
      assert.match(cover, /src="[^"]+&amp;w=1440"/, route)
    }
    assert.doesNotMatch(html, /Private Draft|secret-draft|leaseEndDate|2032-02-29|987654321|98,76,54,321|98\.77 Cr/, route)
  }
  const pageReads = propertyReads
  const lookup = '/api/public/properties/known'
  const published = JSON.parse(await request(lookup)).data
  assert.equal(published.price, null)
  assert.equal('leaseEndDate' in published, false)
  assert.equal(propertyReads, pageReads + 1, 'API bypasses the page cache')
  async function session() {
    const body = await request('/api/auth/session', 200, { headers: { cookie } })
    return JSON.parse(body).data.session
  }
  assert.equal((await session()).userId, user)
  const media = '/api/media/' + image
  for (let i = 0; i < 2; i++) {
    const original = await fetch(origin + media)
    assert.match(original.headers.get('cache-control'), /no-store/)
    assert.deepEqual(Buffer.from(await original.arrayBuffer()), jpeg)
  }
  assert.equal(published.coverUrl, media + '?listing=' + id)
  const photo = await fetch(origin + published.coverUrl)
  assert.equal(photo.headers.get('content-type'), 'image/jpeg')
  assert.deepEqual(Buffer.from(await photo.arrayBuffer()), jpeg)
  assert.match(photo.headers.get('cache-control'), /private, no-cache, must-revalidate/)
  const headers = { 'If-None-Match': photo.headers.get('etag') }
  await request(published.coverUrl, 304, { headers })
  await request(media + '?listing=' + randomUUID(), 404, { headers })
  await request(media + '?w=256', 400)
  await request(published.coverUrl + '&w=257', 400)
  assert.equal(downloads, 3)

  const variants = new Map([[published.coverUrl, headers]])
  for (const width of [256, 640]) {
    const url = published.coverUrl + '&w=' + width
    // A validator for the original (or another width) must not suppress this body.
    const preview = await fetch(origin + url, { headers: [...variants.values()].at(-1) })
    assert.equal(preview.status, 200)
    assert.equal(preview.headers.get('content-type'), 'image/webp')
    assert.match(preview.headers.get('cache-control'), /private, no-cache, must-revalidate/)
    const bytes = Buffer.from(await preview.arrayBuffer())
    const info = await sharp(bytes).metadata()
    assert.equal(info.format, 'webp')
    assert.equal(info.width, width)
    assert.equal(info.height, width * 3 / 4)
    const etag = preview.headers.get('etag')
    assert.ok(etag)
    for (const previous of variants.values()) assert.notEqual(etag, previous['If-None-Match'])
    const validator = { 'If-None-Match': etag }
    variants.set(url, validator)

    const reads = propertyReads, stored = downloads
    const repeat = await fetch(origin + url)
    assert.equal(repeat.headers.get('etag'), etag)
    assert.deepEqual(Buffer.from(await repeat.arrayBuffer()), bytes)
    await request(url, 304, { headers: validator })
    assert.equal(propertyReads, reads + 2, 'Both cache hits recheck publication')
    assert.equal(downloads, stored, 'Cached previews must not download the source again')
  }

  async function assertRevoked() {
    for (const [url, validator] of variants) {
      await request(url, 404)
      await request(url, 404, { headers: validator })
    }
  }
  const stored = downloads
  tables.property_media[0].agency_id = randomUUID()
  await assertRevoked()
  tables.property_media[0].agency_id = agency
  assert.equal(downloads, stored)
  await request('/api/properties/' + id + '/unpublish', 200, { method: 'POST', headers: { cookie } })
  assert.equal(home.publication_status, 'draft')
  const before = propertyReads
  assert.doesNotMatch(await request('/'), /Cache Test Residence/)
  assert.equal(propertyReads, before + 1, 'First request after unpublishing must reload data')
  assert.doesNotMatch(await request('/saved'), /Cache Test Residence/)
  assert.doesNotMatch(await request('/p/known', 404), /Cache Test Residence/)
  await request(lookup, 404)
  await request(media, 404)
  await assertRevoked()
  assert.equal(downloads, stored)
  tables.broker_sessions.length = 0
  assert.equal(await session(), null, 'Session revocation must take effect immediately')
  assert.equal(pageReads, 1, 'Home, saved and detail share the published projection')
})
