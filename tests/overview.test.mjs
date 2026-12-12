import test from 'node:test'
import assert from 'node:assert/strict'
import { summarisePortfolio } from '../src/lib/server/overview.ts'

test('reach counts unique published properties, activity retains historic views', () => {
  const records = [
    {
      id: 'a',
      listingType: 'sale',
      publicationStatus: 'published',
      availabilityStatus: 'available',
    },
    {
      id: 'b',
      listingType: 'rent',
      publicationStatus: 'published',
      availabilityStatus: 'rented',
    },
    {
      id: 'c',
      listingType: 'sale',
      publicationStatus: 'archived',
      availabilityStatus: 'sold',
    },
    {
      id: 'd',
      listingType: 'rent',
      publicationStatus: 'draft',
      availabilityStatus: 'available',
    },
  ]
  const activity = ['a', 'a', 'c', 'd'].map((propertyId) => ({
    propertyId,
    eventType: 'view',
  }))
  const leads = [{ propertyId: 'a', name: 'Private buyer' }]
  const requests = [{ propertyId: 'b' }]
  const stats = (type) =>
    summarisePortfolio(records, leads, requests, activity, type)
  assert.equal(stats().total, 3)
  assert.equal(stats().published, 2)
  assert.equal(stats().viewed, 1)
  assert.equal(stats('sale').sold, 0)
  assert.equal(stats('sale').enquiries, 1)
  assert.equal(stats('sale').visits, 0)
  assert.equal(stats('sale').events.find((e) => e.type === 'view').count, 3)
  assert.equal(stats('rent').rented, 1)
  assert.equal(stats('rent').viewed, 0)
  assert.equal(stats('rent').enquiries, 0)
  assert.equal(stats('rent').visits, 1)
  assert.ok(!JSON.stringify(stats()).includes('Private buyer'))
  assert.equal(summarisePortfolio([], [], [], []).viewed, 0)
})
