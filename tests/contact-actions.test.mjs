import assert from 'node:assert/strict'
import test from 'node:test'
import { signIn, startDemo } from './demo.mjs'

async function markup(origin, path) {
  const response = await fetch(origin + path, { redirect: 'error' })
  assert.equal(response.status, 200, path)
  return (await response.text()).replace(/<script\b[^>]*>.*?<\/script>/gs, '')
}

test('property contact options follow the configured agency and current listing', async (t) => {
  const { origin, directory } = await startDemo(t)
  const cookie = await signIn(origin, directory)
  async function configure(phone, whatsappNumber) {
    const response = await fetch(origin + '/api/settings', {
      method: 'PATCH',
      redirect: 'error',
      headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ phone, whatsappNumber }),
    })
    assert.equal(response.status, 200)
  }

  async function contact(slug = 'palm-court-1001') {
    const html = await markup(origin, '/p/' + slug)
    const panel = html.match(/<aside\b[^>]*aria-label="Contact the agent"[^>]*>(.*?)<\/aside>/s)?.[1]
    assert.ok(panel, 'Missing agent contact panel')
    assert.equal(panel.match(/Request a visit/g)?.length, 1)
    assert.doesNotMatch(panel, /wa\.me|whatsapp/i)
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    assert.equal(new URL(canonical).pathname, '/p/' + slug)
    return panel
  }

  const whatsapp = '+91 98765 43210'
  await configure('+91 93226-50632', whatsapp)
  for (const slug of ['palm-court-1001', 'harbour-house-1002']) {
    const panel = await contact(slug)
    assert.deepEqual(panel.match(/href="tel:[^"]*"/g), ['href="tel:+919322650632"'])
    assert.match(panel.replace(/<[^>]+>/g, ' '), /Call\s+Sandipbhai/)
    assert.equal(panel.match(/data-agent-portrait/g)?.length, 1)
    assert.doesNotMatch(panel, /sandip-lion/)
    assert.doesNotMatch(panel, /Enquire/)
  }

  await configure('+91 98765 43211', '')
  const phoneOnly = await contact()
  assert.deepEqual(phoneOnly.match(/href="tel:[^"]*"/g), ['href="tel:+919876543211"'])
  assert.match(phoneOnly, /Call agent/)
  assert.doesNotMatch(phoneOnly, /Sandipbhai|data-agent-portrait|Enquire/)

  for (const whatsappNumber of [whatsapp, '']) {
    await configure('', whatsappNumber)
    const noPhone = await contact()
    assert.match(noPhone, /Enquire/)
    assert.doesNotMatch(noPhone, /tel:|Sandipbhai|data-agent-portrait/)
  }
})

test('the tab uses the tighter favicon and Apple keeps the original artwork', async (t) => {
  const { origin } = await startDemo(t)
  const html = await markup(origin, '/')
  for (const [rel, path] of [
    ['icon', '/brand/property-pe-tab.png'],
    ['apple-touch-icon', '/brand/property-pe-black.png'],
  ]) {
    const tag = html.match(/<link\b[^>]*>/g)?.find((link) => link.includes(`rel="${rel}"`))
    assert.ok(tag?.includes(`href="${path}"`), `Missing ${rel} for ${path}`)
    const response = await fetch(origin + path, { redirect: 'error' })
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'image/png')
  }
})
