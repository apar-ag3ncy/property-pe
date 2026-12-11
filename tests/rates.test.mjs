import assert from 'node:assert/strict'
import test from 'node:test'
import { cardRateLabel, emiEstimate, priceLabel, propertyRatesPath, viewCountLabel } from '../src/lib/presentation.ts'

const sale = { listingType: 'sale', priceDisplayType: 'amount', price: 20_000_000 }

test('a two-crore sale links the monthly teaser to its full pricing', () => {
  assert.equal(cardRateLabel(sale), 'Est. EMI from ₹67k/mo')
  assert.deepEqual(emiEstimate(sale), { monthly: 66915, loan: 8_000_000, downPayment: 12_000_000 })
  assert.equal(priceLabel(sale), '₹2 Cr')
  assert.equal(propertyRatesPath('palm-court-1001'), '/p/palm-court-1001#rates')
})

test('rent and undisclosed prices do not produce a purchase EMI', () => {
  const rental = { ...sale, listingType: 'rent', price: 69000 }
  const hidden = { ...sale, priceDisplayType: 'on-request' }
  assert.equal(cardRateLabel(rental), 'Rental rates inside')
  assert.equal(emiEstimate(rental), null)
  for (const p of [hidden, { ...sale, price: null }]) {
    assert.equal(cardRateLabel(p), 'Rates on request')
    assert.equal(emiEstimate(p), null)
  }
})

test('the interest line displays the recorded view total', () => {
  assert.deepEqual([0, 1, 10].map(viewCountLabel), ['0 views', '1 view', '10 views'])
})
