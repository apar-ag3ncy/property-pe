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
import qrcode from 'qrcode-generator'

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
  assert.match(homeHtml, /href="\/login"/)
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

async function decodedLinks(bytes, expectedCount) {
  const { width, height } = await sharp(bytes).metadata()
  const regions = [{ left: 0, top: 0, width, height }]
  if (expectedCount > 1) {
    // A QR reader selects one code at a time. Frame overlapping regions of the
    // actual card as a recipient would when aiming at one of the two labels.
    const frameWidth = Math.ceil(width * 0.62)
    const frameHeight = Math.ceil(height * 0.62)
    for (const top of [0, height - frameHeight]) {
      for (const left of [0, width - frameWidth]) {
        regions.push({ left, top, width: frameWidth, height: frameHeight })
      }
    }
  }
  const links = new Set()
  for (const frame of regions) {
    const rgba = await sharp(bytes)
      .extract(frame)
      .toColourspace('srgb')
      .ensureAlpha()
      .raw()
      .toBuffer()
    const code = jsQR(new Uint8ClampedArray(rgba), frame.width, frame.height, {
      inversionAttempts: 'dontInvert',
    })
    if (code) links.add(code.data)
    if (links.size === expectedCount) break
  }
  assert.equal(
    links.size,
    expectedCount,
    'Each printed QR should decode independently from the finished card.',
  )
  return [...links].sort()
}

// A non-encoded calibration pattern stands in for a broker's QR image. Sampling
// its distinct cells catches substitution, cropping and loss of the white border.
const artworkCells = ['10011', '01000', '10101', '01101', '11010']
async function registrationFixture() {
  const pixels = Buffer.from(
    artworkCells
      .join('')
      .split('')
      .map((cell) => (cell === '1' ? 0 : 255)),
  )
  return sharp(pixels, { raw: { width: 5, height: 5, channels: 1 } })
    .resize(200, 200, { kernel: 'nearest' })
    .png()
    .toBuffer()
}
async function assertRegistrationArtwork(bytes) {
  const { data, info } = await sharp(bytes)
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const tile = { x: 16, y: info.height - 16 - 156, size: 156 }
  const pixel = (x, y) =>
    data[
      Math.floor(tile.y + y * tile.size) * info.width +
        Math.floor(tile.x + x * tile.size)
    ]
  for (const [row, line] of artworkCells.entries()) {
    for (const [column, cell] of [...line].entries()) {
      const sample = pixel((column + 1.5) / 7, (row + 1.5) / 7)
      assert.ok(
        cell === '1' ? sample < 12 : sample > 242,
        'Uploaded registration artwork should retain its black and white cells.',
      )
    }
  }
  for (const [x, y] of [
    [0.06, 0.5],
    [0.94, 0.5],
    [0.5, 0.06],
    [0.5, 0.94],
  ]) {
    assert.ok(
      pixel(x, y) > 248,
      'There should be uninterrupted white space around the uploaded registration artwork.',
    )
  }
}

test(
  'digital cards preserve photo colour, rates links, registration artwork and publication privacy',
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
    assert.equal((await card()).status, 404)

    // Seed one other agency's private row only inside this temporary test database.
    const db = new DatabaseSync(path.join(directory, 'workspace.sqlite'))
    const foreignSlug = 'studio-five-other-agency'
    try {
      const row = JSON.parse(
        db.prepare('SELECT record FROM properties WHERE id=?').get(property.id)
          .record,
      )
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
    await api(origin, 'uploads', { method: 'POST', cookie, form })
    await api(origin, edit + '/publish', { method: 'POST', cookie })
    const shared = await card('?format=landscape&theme=signature')
    const etag = shared.headers.get('etag')
    assert.ok(etag)
    assert.match(shared.headers.get('cache-control'), /must-revalidate/)
    const originalImage = await png(shared, 1200, 630, true)
    const ratesPath = '/p/' + property.slug + '#rates'
    const page = await (await fetch(origin + '/p/' + property.slug)).text()
    const canonical = page.match(/<link rel="canonical" href="([^"]+)"/)[1]
    assert.equal(new URL(canonical).pathname, '/p/' + property.slug)
    const ratesUrl = new URL(ratesPath, canonical).href
    assert.deepEqual(await decodedLinks(originalImage, 1), [ratesUrl])
    const ogUrl = page.match(/<meta property="og:image" content="([^"]+)"/)[1]
    const twitterUrl = page.match(
      /<meta name="twitter:image" content="([^"]+)"/,
    )[1]
    assert.equal(twitterUrl, ogUrl)
    const socialUrl = new URL(ogUrl.replaceAll('&amp;', '&'))
    assert.equal(socialUrl.searchParams.get('social'), '1')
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
    assert.deepEqual(await decodedLinks(jpeg, 1), [ratesUrl])
    assert.equal(
      (await card(socialUrl.search, { 'if-none-match': socialTag })).status,
      304,
    )
    assert.equal((await card('/download?social=1')).status, 400)
    assert.equal((await card('?format=portrait&social=1')).status, 400)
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

    const registration = new FormData()
    registration.set('propertyId', property.id)
    registration.set('kind', 'rera-qr')
    registration.set(
      'file',
      new File([await registrationFixture()], 'registration-art.png', {
        type: 'image/png',
      }),
    )
    const { data: upload } = await api(origin, 'uploads', {
      method: 'POST',
      cookie,
      form: registration,
    })
    const withQr = await card('?theme=signature', { 'if-none-match': etag })
    assert.notEqual(withQr.headers.get('etag'), etag)
    await assertRegistrationArtwork(await png(withQr, 1200, 630, true))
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
    const officialUrl = 'https://registry.example.test/official-project-qr'
    const official = qrcode(0, 'M')
    official.addData(officialUrl)
    official.make()
    const officialForm = new FormData()
    officialForm.set('propertyId', property.id)
    officialForm.set('kind', 'rera-qr')
    officialForm.set(
      'file',
      new File(
        [
          await sharp(Buffer.from(official.createSvgTag(6, 24)))
            .png()
            .toBuffer(),
        ],
        'official.png',
        { type: 'image/png' },
      ),
    )
    const { data: officialUpload } = await api(origin, 'uploads', {
      method: 'POST',
      cookie,
      form: officialForm,
    })
    for (const theme of ['signature', 'editorial', 'classic']) {
      const jpeg = await card('?social=1&theme=' + theme)
      assert.equal(jpeg.status, 200)
      const compressed = Buffer.from(await jpeg.arrayBuffer())
      assert.ok(compressed.byteLength <= 500_000)
      assert.deepEqual(
        await decodedLinks(compressed, 2),
        [ratesUrl, officialUrl].sort(),
      )
      for (const [format, width, height] of [
        ['landscape', 1200, 630],
        ['square', 1080, 1080],
        ['portrait', 1080, 1350],
      ]) {
        const bytes = await png(
          await card('?theme=' + theme + '&format=' + format),
          width,
          height,
        )
        assert.deepEqual(
          await decodedLinks(bytes, 2),
          [ratesUrl, officialUrl].sort(),
          theme + ' ' + format + ' should contain both distinct scan targets.',
        )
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
    assert.equal(
      (await fetch(origin + '/api/media/' + officialUpload.id)).status,
      404,
    )
    for (const suffix of ['', '?social=1', '/download']) {
      const denied = await card(suffix, { 'if-none-match': etag })
      assert.equal(denied.status, 404)
      assert.match(denied.headers.get('cache-control'), /no-store/)
    }
    await api(origin, edit, { method: 'DELETE', cookie })
    assert.equal((await card()).status, 404)
  },
)
