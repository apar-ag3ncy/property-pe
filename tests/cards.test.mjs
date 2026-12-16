// Run from the project root after npm run build: node --test tests/cards.test.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { access, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import jsQR from 'jsqr'

const root = fileURLToPath(new URL('../', import.meta.url))

async function freePort() {
  const probe = createServer()
  probe.listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address()
  await new Promise((resolve) => probe.close(resolve))
  return port
}

async function startIsolatedApp(t, env = {}) {
  await access(path.join(root, '.next/BUILD_ID')).catch(() => {
    throw new Error('Create the production build with npm run build first.')
  })
  const port = await freePort()
  const origin = 'http://127.0.0.1:' + port
  const directory = await mkdtemp(path.join(tmpdir(), 'property-pe-card-test-'))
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
      env: {
        ...process.env,
        NODE_ENV: 'production',
        PROPERTY_PE_DEMO: '1',
        PROPERTY_PE_DATA_DIR: directory,
        VERCEL: '',
        NEXT_TELEMETRY_DISABLED: '1',
        NEXT_PUBLIC_SITE_URL: origin,
        PROPERTY_PE_PUBLIC_PREVIEW: '0',
        ...env,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  let log = ''
  for (const stream of [server.stdout, server.stderr])
    stream.on('data', (chunk) => {
      log = (log + chunk.toString()).slice(-3000)
    })
  const exit = once(server, 'close')
  t.after(async () => {
    if (server.exitCode === null && server.signalCode === null)
      server.kill('SIGTERM')
    await exit
    await rm(directory, { recursive: true, force: true })
  })
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    if (server.exitCode !== null) break
    const response = await fetch(
      origin + '/api/public/properties/palm-court-1001',
    ).catch(() => null)
    if (response?.ok) return { origin, directory }
    await sleep(150)
  }
  throw new Error('The isolated production server did not start. ' + log)
}

test('a Vercel import without an agency database serves rates and keeps the sample catalog read-only', async (t) => {
  const { origin, directory } = await startIsolatedApp(t, {
    VERCEL: '1',
    PROPERTY_PE_PUBLIC_PREVIEW: '1',
    NEXT_PUBLIC_SUPABASE_URL: '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
    SUPABASE_SERVICE_ROLE_KEY: '',
  })
  const home = await fetch(origin)
  assert.equal(home.status, 200)
  const homeHtml = await home.text()
  assert.match(homeHtml, /href="\/p\/palm-court-1001#rates"/)
  assert.doesNotMatch(homeHtml, /href="\/(?:login|dashboard)\b|Agent login/i)
  const login = await fetch(origin + '/login', { redirect: 'manual' })
  assert.equal(login.status, 200)
  const loginHtml = await login.text()
  assert.match(loginHtml, /<h1>Admin sign in<\/h1>/)
  assert.doesNotMatch(loginHtml, /type="password"/)
  const dashboard = await fetch(origin + '/dashboard', { redirect: 'manual' })
  assert.equal(dashboard.status, 307)
  assert.equal(new URL(dashboard.headers.get('location'), origin).pathname, '/login')
  const rates = await fetch(origin + '/p/palm-court-1001')
  assert.equal(rates.status, 200)
  assert.match(await rates.text(), /id="rates"/)
  // Anonymous image choices must leave the default card and link preview intact.
  const card = '/api/cards/palm-court-1001?social=1&format=portrait'
  const readCard = async (theme = '') => {
    const response = await fetch(origin + card + theme)
    assert.equal(response.status, 200)
    return Buffer.from(await response.arrayBuffer())
  }
  const original = await readCard()
  const editorial = await readCard('&theme=editorial')
  const classic = await readCard('&theme=classic')
  assert.notDeepEqual(editorial, original)
  assert.notDeepEqual(classic, original)
  assert.notDeepEqual(editorial, classic)
  assert.deepEqual(await readCard(), original)
  const { data: unchanged } = await api(origin, 'public/properties/palm-court-1001')
  assert.equal(unchanged.cardTheme, 'signature')
  const { data: session } = await api(origin, 'auth/session')
  assert.deepEqual(session, { session: null, demoLogin: null })
  for (const endpoint of ['auth/login', 'enquiries', 'events', 'site-visits']) {
    const response = await fetch(origin + '/api/' + endpoint, {
      method: 'POST',
    })
    assert.equal(response.status, 403, endpoint)
  }
  assert.deepEqual(await readdir(directory), [])
})

async function api(origin, pathname, options = {}) {
  const { method = 'GET', cookie, json, form } = options
  const headers = { origin }
  if (cookie) headers.cookie = cookie
  if (json) headers['content-type'] = 'application/json'
  const response = await fetch(origin + '/api/' + pathname, {
    method,
    headers,
    body: form || (json && JSON.stringify(json)),
  })
  assert.ok(response.ok, pathname + ' responded ' + response.status)
  return { response, data: (await response.json()).data }
}

async function png(response, width, height, verifyPixels = false) {
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('content-type'), 'image/png')
  const bytes = Buffer.from(await response.arrayBuffer())
  const image = sharp(bytes)
  const info = await image.metadata()
  assert.deepEqual([info.width, info.height], [width, height])
  if (verifyPixels) {
    const { data, info: raw } = await image
      .toColourspace('srgb')
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    assert.equal(raw.channels, 3)
    const pixel = (Math.floor(height / 2) * width + Math.floor(width * 0.2)) * 3
    const colour = [206, 66, 45]
    for (let channel = 0; channel < 3; channel++) {
      assert.ok(
        Math.abs(data[pixel + channel] - colour[channel]) <= 5,
        'The uploaded cover must retain its original colour.',
      )
    }
    // Signature's right-hand brand and details panel stays monochrome.
    for (let y = 0; y < height; y++) {
      for (let x = 632; x < width; x++) {
        const i = (y * width + x) * 3
        assert.ok(
          data[i] === data[i + 1] && data[i + 1] === data[i + 2],
          'Card typography and branding must remain monochrome.',
        )
      }
    }
  }
  return bytes
}

async function assertNoQr(bytes) {
  const { data, info } = await sharp(bytes)
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  assert.equal(
    jsQR(new Uint8ClampedArray(data), info.width, info.height),
    null,
    'The exported card must not contain a QR code.',
  )
}

test(
  'digital cards omit QR codes and preserve colour, registration text and publication privacy',
  { timeout: 120000 },
  async (t) => {
    const { origin, directory } = await startIsolatedApp(t)
    const credentials = JSON.parse(
      await readFile(path.join(directory, 'demo-login'), 'utf8'),
    )
    assert.equal(credentials.username, 'propertype')
    const { data: emailSession } = await api(origin, 'auth/login', {
      method: 'POST',
      json: { email: credentials.email, password: credentials.password },
    })
    const { response: login, data: usernameSession } = await api(origin, 'auth/login', {
      method: 'POST',
      json: { email: credentials.username, password: credentials.password },
    })
    assert.equal(usernameSession.userId, emailSession.userId)
    const cookie = login.headers.get('set-cookie').split(';')[0]
    // A reduced-body fixture exercises absent optional pricing, specifications and media.
    const { data: property } = await api(origin, 'properties', {
      method: 'POST',
      cookie,
      json: { title: 'Studio Five', city: 'Pune' },
    })
    const edit = 'properties/' + property.id
    const card = (suffix = '', headers = {}) =>
      fetch(origin + '/api/cards/' + property.slug + suffix, { headers })
    const privatePreview = await card('', { cookie })
    assert.match(
      privatePreview.headers.get('cache-control'),
      /private, no-store/,
    )
    assert.equal(privatePreview.headers.get('etag'), null)
    await png(privatePreview, 1200, 630)
    const editorialDraft = await card('?theme=editorial&format=portrait', { cookie })
    assert.equal(editorialDraft.headers.get('cache-control'), 'private, no-store')
    await png(editorialDraft, 1080, 1350)
    assert.equal((await card()).status, 404)

    // Make typography deterministic across image scans. Randomly generated
    // references can form false finder patterns on the solid test cover.
    const db = new DatabaseSync(path.join(directory, 'workspace.sqlite'))
    const foreignSlug = 'studio-five-other-agency'
    try {
      const row = JSON.parse(
        db.prepare('SELECT record FROM properties WHERE id=?').get(property.id)
          .record,
      )
      row.referenceNumber = 'PP-1001'
      db.prepare('UPDATE properties SET record=? WHERE id=?').run(
        JSON.stringify(row), property.id,
      )
      // Seed one other agency's private row in this temporary test database.
      const other = {
        ...row,
        id: crypto.randomUUID(),
        agencyId: crypto.randomUUID(),
        slug: foreignSlug,
      }
      db.prepare('INSERT INTO properties(id,record) VALUES(?,?)').run(
        other.id,
        JSON.stringify(other),
      )
    } finally {
      db.close()
    }
    assert.equal(
      (
        await fetch(origin + '/api/cards/' + foreignSlug, {
          headers: { cookie },
        })
      ).status,
      404,
    )

    const colour = await sharp({
      create: { width: 800, height: 600, channels: 3, background: '#ce422d' },
    })
      .jpeg()
      .toBuffer()
    const form = new FormData()
    form.set('propertyId', property.id)
    form.set('kind', 'image')
    form.set('file', new File([colour], 'cover.jpg', { type: 'image/jpeg' }))
    const { data: upload } = await api(origin, 'uploads', { method: 'POST', cookie, form })
    await api(origin, edit + '/publish', { method: 'POST', cookie })
    const shared = await card('?format=landscape&theme=signature')
    const etag = shared.headers.get('etag')
    assert.ok(etag)
    assert.match(shared.headers.get('cache-control'), /must-revalidate/)
    const originalImage = await png(shared, 1200, 630, true)
    const page = await (await fetch(origin + '/p/' + property.slug)).text()
    const canonical = page.match(/<link rel="canonical" href="([^"]+)"/)[1]
    assert.equal(new URL(canonical).pathname, '/p/' + property.slug)
    assert.match(page, /id="rates"/)
    await assertNoQr(originalImage)
    const ogUrl = page.match(/<meta property="og:image" content="([^"]+)"/)[1]
    const twitterUrl = page.match(
      /<meta name="twitter:image" content="([^"]+)"/,
    )[1]
    assert.equal(twitterUrl, ogUrl)
    const socialUrl = new URL(ogUrl.replaceAll('&amp;', '&'))
    assert.equal(socialUrl.searchParams.get('social'), '1')
    assert.equal(socialUrl.searchParams.get('format'), 'landscape')
    assert.match(page, /<meta property="og:image:type" content="image\/jpeg"/)
    const social = await card(socialUrl.search, { 'if-none-match': etag })
    assert.equal(social.status, 200)
    assert.equal(social.headers.get('content-type'), 'image/jpeg')
    assert.match(social.headers.get('content-disposition'), /^inline;.*\.jpg"/)
    const socialTag = social.headers.get('etag')
    assert.ok(socialTag)
    assert.notEqual(socialTag, etag)
    const jpeg = Buffer.from(await social.arrayBuffer())
    assert.ok(jpeg.byteLength <= 500_000)
    const wireLength = social.headers.get('content-length')
    if (wireLength !== null && !social.headers.has('content-encoding')) {
      assert.equal(Number(wireLength), jpeg.byteLength)
    }
    const imageInfo = await sharp(jpeg).metadata()
    assert.deepEqual(
      [imageInfo.format, imageInfo.width, imageInfo.height],
      ['jpeg', 1200, 630],
    )
    await assertNoQr(jpeg)
    assert.equal(
      (await card(socialUrl.search, { 'if-none-match': socialTag })).status,
      304,
    )
    assert.equal((await card('/download?social=1')).status, 400)
    assert.equal((await card('?format=square&social=1')).status, 400)
    assert.equal((await card('?format=unknown&social=1')).status, 400)
    assert.equal(
      (
        await card('?format=landscape&theme=signature', {
          'if-none-match': etag,
        })
      ).status,
      304,
    )
    await api(origin, 'events', {
      method: 'POST',
      json: {
        propertyId: property.id,
        eventType: 'view',
        source: 'property-page',
      },
    })
    const afterView = await card('?theme=signature', { 'if-none-match': etag })
    assert.notEqual(afterView.headers.get('etag'), etag)
    assert.notDeepEqual(
      await png(afterView, 1200, 630, true),
      originalImage,
      'A genuine view event updates the printed view-count label.',
    )

    // Old clients cannot reintroduce registration artwork. A pre-existing
    // upload should be hidden from the API, editor and card renderer.
    form.set('kind', 'rera-qr')
    const retired = await fetch(origin + '/api/uploads', {
      method: 'POST',
      headers: { origin, cookie },
      body: form,
    })
    assert.equal(retired.status, 400)
    const legacyId = crypto.randomUUID()
    const legacy = new DatabaseSync(path.join(directory, 'workspace.sqlite'))
    try {
      const existing = JSON.parse(
        legacy.prepare('SELECT record FROM property_media WHERE id=?').get(upload.id).record,
      )
      legacy.prepare('INSERT INTO property_media(id,record) VALUES(?,?)').run(
        legacyId,
        JSON.stringify({ ...existing, id: legacyId, kind: 'rera-qr' }),
      )
    } finally {
      legacy.close()
    }
    for (const [endpoint, headers] of [
      ['public/properties/' + property.slug, {}],
      [edit, { cookie }],
    ]) {
      const listing = await fetch(origin + '/api/' + endpoint, { headers })
      assert.equal(listing.status, 200)
      assert.doesNotMatch(await listing.text(), new RegExp(legacyId))
      const file = await fetch(origin + '/api/media/' + legacyId, { headers })
      assert.equal(file.status, 404)
    }

    const changeRegistration = async (registrationFields) => {
      await api(origin, edit, {
        method: 'PATCH',
        cookie,
        json: registrationFields,
      })
      const response = await card('?theme=signature')
      return {
        etag: response.headers.get('etag'),
        image: await png(response, 1200, 630),
      }
    }
    const registrationFields = {
      reraStatus: 'registered',
      reraNumber: 'TEST-REG-001',
    }
    const withRegistration = await changeRegistration({
      ...registrationFields,
      reraVerificationUrl: 'https://registry.example.test/project/a',
    })
    const sameHost = await changeRegistration({
      reraVerificationUrl: 'https://registry.example.test/private-path?q=123',
    })
    assert.deepEqual(
      withRegistration.image,
      sameHost.image,
      'A verification path or query must never appear on the card.',
    )
    const newHost = await changeRegistration({
      reraVerificationUrl: 'https://other-registry.example.test/project/a',
    })
    assert.notDeepEqual(
      sameHost.image,
      newHost.image,
      'The supplied regulator hostname must appear on the card.',
    )
    const newReference = await changeRegistration({
      reraNumber: 'TEST-REG-002',
    })
    assert.notDeepEqual(
      newHost.image,
      newReference.image,
      'The supplied registration reference must appear on the card.',
    )
    for (const theme of ['signature', 'editorial', 'classic']) {
      const jpeg = await card('?social=1&theme=' + theme)
      assert.equal(jpeg.status, 200)
      const compressed = Buffer.from(await jpeg.arrayBuffer())
      assert.ok(compressed.byteLength <= 500_000)
      await assertNoQr(compressed)
      let previousTag = jpeg.headers.get('etag')
      for (const [format, height] of [['portrait', 1350], ['story', 1920]]) {
        const query = '?social=1&theme=' + theme + '&format=' + format
        const response = await card(query, { 'if-none-match': previousTag })
        assert.equal(response.status, 200)
        assert.equal(response.headers.get('content-type'), 'image/jpeg')
        assert.equal(
          response.headers.get('content-disposition'),
          `inline; filename="${property.slug}-1080x${height}.jpg"`,
        )
        const bytes = Buffer.from(await response.arrayBuffer())
        const metadata = await sharp(bytes).metadata()
        assert.deepEqual(
          [metadata.format, metadata.width, metadata.height],
          ['jpeg', 1080, height],
        )
        if (theme === 'editorial') {
          // The silver treatment belongs to the frame, never the photograph.
          const pixel = await sharp(bytes)
            .extract({ left: 540, top: height / 2, width: 1, height: 1 })
            .raw()
            .toBuffer()
          assert.ok(pixel[0] > 190 && pixel[1] < 80 && pixel[2] < 60)
        }
        await assertNoQr(bytes)
        previousTag = response.headers.get('etag')
        assert.ok(previousTag)
        assert.equal((await card(query, { 'if-none-match': previousTag })).status, 304)
      }
      for (const [format, width, height] of [
        ['landscape', 1200, 630],
        ['square', 1080, 1080],
        ['portrait', 1080, 1350],
        ['story', 1080, 1920],
      ]) {
        const bytes = await png(
          await card('?theme=' + theme + '&format=' + format),
          width,
          height,
        )
        await assertNoQr(bytes)
      }
    }
    const portrait = await card('/download?theme=editorial')
    assert.match(portrait.headers.get('content-disposition'), /^attachment;/)
    await png(portrait, 1080, 1350)
    await png(await card('?format=square&theme=classic'), 1080, 1080)
    assert.equal((await card('?theme=unknown')).status, 400)
    await api(origin, edit, {
      method: 'PATCH',
      cookie,
      json: { title: 'Updated studio', price: 6400000 },
    })
    const changed = await card('?format=landscape&theme=signature', {
      'if-none-match': newReference.etag,
    })
    assert.notEqual(changed.headers.get('etag'), newReference.etag)
    assert.notDeepEqual(await png(changed, 1200, 630), newReference.image)
    await api(origin, edit + '/unpublish', { method: 'POST', cookie })
    assert.equal((await fetch(origin + '/api/media/' + upload.id)).status, 404)
    for (const suffix of [
      '', '?social=1', '?social=1&format=portrait', '?social=1&format=story', '/download',
    ]) {
      const denied = await card(suffix, { 'if-none-match': etag })
      assert.equal(denied.status, 404)
      assert.match(denied.headers.get('cache-control'), /no-store/)
    }
    await api(origin, edit, { method: 'DELETE', cookie })
    assert.equal((await card()).status, 404)
  },
)
