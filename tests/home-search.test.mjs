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
