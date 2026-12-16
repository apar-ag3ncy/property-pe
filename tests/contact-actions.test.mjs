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
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    assert.equal(new URL(canonical).pathname, '/p/' + slug)
    return { panel, canonical }
  }

  const whatsapp = '+91 98765 43210'
  await configure('+91 93226-50632', whatsapp)
  for (const [slug, title] of [
    ['palm-court-1001', 'Palm Court'],
    ['harbour-house-1002', 'Harbour House'],
  ]) {
    const { panel, canonical } = await contact(slug)
    assert.match(panel, /href="tel:\+919322650632"/)
    assert.match(panel.replace(/<[^>]+>/g, ' '), /Call\s+Sandipbhai/)
    assert.equal(panel.match(/data-agent-portrait/g)?.length, 1)
    assert.doesNotMatch(panel, /sandip-lion/)
    assert.doesNotMatch(panel, /Enquire/)
    const links = [...panel.matchAll(/href="(https:\/\/wa\.me\/[^"]+)"/g)]
    assert.equal(links.length, 1)
    const url = new URL(links[0][1])
    assert.equal(url.pathname, '/919876543210')
    const message = url.searchParams.get('text')
    assert.ok(message.includes(title))
    assert.equal(message.split('\n').at(-1), canonical)
  }

  await configure('+91 98765 43211', '')
  const { panel: phoneOnly } = await contact()
  assert.match(phoneOnly, /href="tel:\+919876543211"/)
  assert.match(phoneOnly, /Call agent/)
  assert.match(phoneOnly, /Enquire/)
  assert.doesNotMatch(phoneOnly, /Sandipbhai|data-agent-portrait|wa\.me/)

  await configure('', whatsapp)
  const { panel: chatOnly } = await contact()
  assert.match(chatOnly, /href="https:\/\/wa\.me\/919876543210\?text=/)
  assert.doesNotMatch(chatOnly, /tel:|Sandipbhai|data-agent-portrait|Enquire/)

  await configure('', '')
  const { panel: noNumbers } = await contact()
  assert.match(noNumbers, /Enquire/)
  assert.doesNotMatch(noNumbers, /tel:|Sandipbhai|data-agent-portrait|wa\.me/)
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
