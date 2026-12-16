import assert from 'node:assert/strict'
import test from 'node:test'
import {
  cardRateLabel, emiEstimate, financeOptions, loanTermsFor, loanTermsLabel,
  priceLabel, propertyRatesPath, summary, viewCountLabel,
} from '../src/lib/presentation.ts'

const sale = { listingType: 'sale', priceDisplayType: 'amount', price: 20_000_000 }

test('a two-crore sale links the monthly teaser to its full pricing', () => {
  assert.equal(cardRateLabel(sale), 'Est. EMI from ₹67k/mo')
  assert.deepEqual(emiEstimate(sale), { monthly: 66915, loan: 8_000_000, downPayment: 12_000_000 })
  assert.equal(priceLabel(sale), '₹2 Cr')
  assert.equal(propertyRatesPath('palm-court-1001'), '/p/palm-court-1001#rates')
})

test('the agent rate follows a sale into its public summary, card and EMI', () => {
  const property = { ...sale, annualInterestPercent: 8.75 }
  const listing = summary(property)
  assert.equal(listing.annualInterestPercent, 8.75)
  assert.equal(loanTermsLabel(loanTermsFor(listing)), '60% down · 8.75% p.a. · 20 years')
  assert.equal(cardRateLabel(listing), 'Est. EMI from ₹71k/mo')
  assert.equal(emiEstimate(property).monthly, 70697)
  assert.equal(loanTermsFor(sale).annualInterestPercent, 8)
})

test('finance options use the listing rate and round interest only after the full term', () => {
  const property = { ...sale, annualInterestPercent: 8.75 }
  const plans = financeOptions(property, 60)
  assert.deepEqual(
    plans.map(({ loanYears, monthly, totalInterest }) => [loanYears, monthly, totalInterest]),
    [
      [10, 100261, 4_031_368],
      [15, 79956, 6_392_061],
      [20, 70697, 8_967_246],
      [25, 65771, 11_731_447],
      [30, 62936, 14_656_972],
    ],
  )
  assert.deepEqual(financeOptions(property, 40).find((p) => p.loanYears === 20), {
    loanYears: 20, monthly: 106045, totalInterest: 13_450_868,
    loan: 12_000_000, downPayment: 8_000_000,
  })
  assert.deepEqual(financeOptions(property, -1), [])
  assert.deepEqual(financeOptions(property, 100), [])
})

test('rent and undisclosed prices do not produce a purchase EMI', () => {
  const rental = { ...sale, listingType: 'rent', price: 69000 }
  const hidden = { ...sale, priceDisplayType: 'on-request' }
  assert.equal(cardRateLabel(rental), 'Rental rates inside')
  assert.equal(emiEstimate(rental), null)
  assert.deepEqual(financeOptions(rental, 60), [])
  for (const p of [hidden, { ...sale, price: null }]) {
    assert.equal(cardRateLabel(p), 'Rates on request')
    assert.equal(emiEstimate(p), null)
    assert.deepEqual(financeOptions(p, 60), [])
  }
})

test('the interest line displays the recorded view total', () => {
  assert.deepEqual([0, 1, 10].map(viewCountLabel), ['0 views', '1 view', '10 views'])
})

test('adjusted loan terms affect only the visible sale illustration', () => {
  const terms = { downPaymentPercent: 50, annualInterestPercent: 10, loanYears: 10 }
  assert.deepEqual(emiEstimate(sale, terms), {
    monthly: 132151, loan: 10_000_000, downPayment: 10_000_000,
  })
  assert.equal(emiEstimate(sale, { ...terms, annualInterestPercent: 0 }).monthly, 83333)
  assert.equal(emiEstimate(sale, { ...terms, loanYears: 0 }), null)
  assert.equal(emiEstimate({ ...sale, listingType: 'rent' }, terms), null)
  assert.equal(emiEstimate({ ...sale, priceDisplayType: 'on-request' }, terms), null)
  assert.equal(cardRateLabel(sale), 'Est. EMI from ₹67k/mo')
})
