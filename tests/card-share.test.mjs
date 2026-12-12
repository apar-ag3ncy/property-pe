import assert from 'node:assert/strict'
import test from 'node:test'
import { cardShareData } from '../src/lib/card-share.ts'
import { propertyRatesPath } from '../src/lib/presentation.ts'

const ratesUrl = new URL(
  propertyRatesPath('the-courtyard-1003'),
  'https://property-pe-tau.vercel.app',
).href
const card = new File(['card'], 'the-courtyard-1003-property-card.jpg', {
  type: 'image/jpeg',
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
