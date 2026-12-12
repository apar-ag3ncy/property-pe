import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  defaultSearch,
  findHomes,
  searchFromParams,
  setSearchParams,
} from '../src/lib/home-search.ts'

const home = {
  title: 'Palm Court',
  city: 'Mumbai',
  locality: 'Bandra West',
  configuration: '3 BHK',
  propertyType: 'apartment',
  listingType: 'sale',
  price: 20000000,
  carpetArea: 1050,
  viewCount: 12,
}
const homes = [
  home,
  {
    ...home,
    title: 'Lake House',
    listingType: 'rent',
    configuration: '2 BHK',
    price: 80000,
    carpetArea: 1200,
  },
  { ...home, title: 'West Park', priceDisplayType: 'on-request', price: 42 },
]
const matches = (patch) =>
  findHomes(homes, { ...defaultSearch, ...patch }).map((p) => p.title)
test('search words can span fields in either order and ignore spacing', () => {
  assert.deepEqual(matches({ query: 'bandra 3BHK palm' }), ['Palm Court'])
  assert.deepEqual(
    matches({ query: '2 bhk Mumbai', type: 'apartment', kind: 'rent' }),
    ['Lake House'],
  )
  assert.deepEqual(matches({ query: 'Mumbai', area: 'Powai' }), [])
})
test('common property searches match listing language without changing the chosen filters', () => {
  assert.deepEqual(matches({ query: '3 BHK flat for sale in Bandra' }), [
    'Palm Court',
    'West Park',
  ])
  assert.deepEqual(matches({ query: 'apartments to rent in Mumbai' }), [
    'Lake House',
  ])
  assert.deepEqual(matches({ query: '2-BHK in Bandra', kind: 'sale' }), [])
  assert.deepEqual(matches({ query: '3 BHK in Bandra', kind: 'rent' }), [])
  const larger = [
    { ...home, configuration: '13 BHK' },
    { ...home, configuration: '3 BHK + study' },
  ]
  assert.deepEqual(findHomes(larger, { ...defaultSearch, query: '3bhk' }), [
    larger[1],
  ])
})
test('available homes appear first and price sorts need one listing type', () => {
  const sold = { ...home, availabilityStatus: 'sold' }
  const open = { ...home, availabilityStatus: 'available' }
  assert.deepEqual(findHomes([sold, open], defaultSearch), [open, sold])
  assert.equal(
    searchFromParams(new URLSearchParams('sort=low')).sort,
    'featured',
  )
  assert.equal(
    searchFromParams(new URLSearchParams('listing=rent&sort=low')).sort,
    'low',
  )
})
test('budget respects listing type and hidden rates, sorting is stable and non-mutating', () => {
  assert.deepEqual(matches({ kind: 'sale', max: '20000000' }), ['Palm Court'])
  assert.deepEqual(matches({ kind: 'rent', max: '79999' }), [])
  assert.deepEqual(matches({ sort: 'low' }), [
    'Lake House',
    'Palm Court',
    'West Park',
  ])
  assert.deepEqual(matches({ sort: 'high' }), [
    'Palm Court',
    'Lake House',
    'West Park',
  ])
  assert.equal(matches({ sort: 'space' })[0], 'Lake House')
  assert.equal(matches({})[0], 'Palm Court')
})
test('search survives deep links, clears cleanly and ignores invalid values', () => {
  const params = new URLSearchParams(
    'utm_source=chat&sort=constructor&budget=-2&listing=x',
  )
  assert.deepEqual(searchFromParams(params), defaultSearch)
  const next = {
    ...defaultSearch,
    kind: 'sale',
    query: 'Mumbai',
    area: 'Bandra West',
    max: '20000000',
    sort: 'high',
  }
  setSearchParams(params, next)
  assert.deepEqual(searchFromParams(params), next)
  setSearchParams(params, defaultSearch)
  assert.equal(params.toString(), 'utm_source=chat')
})
