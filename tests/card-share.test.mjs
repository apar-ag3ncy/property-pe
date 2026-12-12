import assert from 'node:assert/strict'
import test from 'node:test'
import { cardShareData } from '../src/lib/card-share.ts'
import {
  propertyRatesPath,
  shareFilename,
  shareImagePath,
  shareSizes,
} from '../src/lib/presentation.ts'

const ratesUrl = new URL(
  propertyRatesPath('the-courtyard-1003'),
  'https://property-pe-tau.vercel.app',
).href
const card = new File(['card'], 'the-courtyard-1003-property-card.jpg', {
  type: 'image/jpeg',
})

test('the two share choices preserve the listing, theme and link preview', () => {
  const p = { slug: 'the-courtyard-1003', cardTheme: 'classic', cardVersion: 42 }
  assert.deepEqual(shareSizes, {
    portrait: { width: 1080, height: 1350 },
    story: { width: 1080, height: 1920 },
  })
  for (const [format, { height }] of Object.entries(shareSizes)) {
    const url = new URL(shareImagePath(p, format), ratesUrl)
    assert.equal(url.pathname, '/api/cards/' + p.slug)
    assert.equal(url.searchParams.get('theme'), 'classic')
    assert.equal(url.searchParams.get('format'), format)
    assert.equal(url.searchParams.get('social'), '1')
    assert.match(url.searchParams.get('v'), /-42$/)
    assert.equal(shareFilename(p.slug, format), p.slug + '-1080x' + height + '.jpg')
  }
  assert.equal(new URL(shareImagePath(p), ratesUrl).searchParams.get('format'), 'landscape')
})

test('the JPEG and a single rates URL are shared together without price or extra copy', () => {
  const payload = cardShareData(card, ratesUrl, () => true)
  assert.deepEqual(payload, {
    files: [card],
    text: 'https://property-pe-tau.vercel.app/p/the-courtyard-1003#rates',
  })
  assert.equal(payload.files[0], card)
})

test('a share implementation that only accepts a separate URL still receives the photo and link', () => {
  const payload = cardShareData(card, ratesUrl, (data) => !data.text)
  assert.deepEqual(payload, { files: [card], url: ratesUrl })
})

test('partial support falls back to card options instead of sending incomplete content', () => {
  assert.equal(
    cardShareData(card, ratesUrl, (data) => !data.files),
    null,
  )
  assert.equal(
    cardShareData(card, ratesUrl, (data) => !data.text && !data.url),
    null,
  )
})

test('one sheet reuses active and prepared images, then discards them on close', async (t) => {
  const { createCardImages } = await import('../src/lib/card-images.ts')
  const images = createCardImages()
  const calls = []
  const original = globalThis.fetch
  t.after(() => {
    images.clear()
    globalThis.fetch = original
  })
  globalThis.fetch = async (url, { priority }) => {
    calls.push([url, priority])
    return new Response('photo', { headers: { 'content-type': 'image/jpeg' } })
  }
  const pending = images.load('portrait')
  assert.equal(images.load('portrait'), pending)
  const portrait = await pending
  const story = await images.load('story', 'low')
  assert.equal(await images.load('story'), story)
  assert.equal(await images.load('portrait'), portrait)
  assert.deepEqual(calls, [['portrait', 'high'], ['story', 'low']])
  images.clear()
  assert.notEqual(await images.load('portrait'), portrait)
  assert.equal(calls.length, 3)
})

test('failed images are retryable and closing the sheet cancels work', async (t) => {
  const { createCardImages } = await import('../src/lib/card-images.ts')
  const images = createCardImages()
  const original = globalThis.fetch
  t.after(() => {
    images.clear()
    globalThis.fetch = original
  })
  globalThis.fetch = async () => new Response(null, { status: 404 })
  await assert.rejects(images.load('story'), /unavailable/)
  globalThis.fetch = async () => new Response('not a photo')
  await assert.rejects(images.load('story'), /Invalid image/)
  globalThis.fetch = (_, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
  const stale = images.load('story')
  images.clear()
  globalThis.fetch = async () => new Response('photo', { headers: { 'content-type': 'image/jpeg' } })
  const fresh = images.load('story')
  await assert.rejects(stale, { name: 'AbortError' })
  assert.equal(await images.load('story'), await fresh)
})
