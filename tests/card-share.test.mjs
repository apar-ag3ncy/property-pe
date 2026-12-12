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
