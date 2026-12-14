import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stationHomes } from '../src/lib/server/station-samples.ts'
import { summary } from '../src/lib/presentation.ts'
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

test('property highlights use published facts and leave missing counts unknown', () => {
  const listing = {
    ...home,
    bedrooms: 3,
    bathrooms: null,
    shortDescription: 'A study opens onto the balcony.',
    agencyId: 'private',
    media: [],
  }
  const preview = summary(listing)
  assert.equal(preview.bedrooms, 3)
  assert.equal(preview.bathrooms, null)
  assert.equal(preview.carpetArea, home.carpetArea)
  assert.equal('shortDescription' in preview, false)
  assert.equal('agencyId' in preview, false)
  assert.equal('media' in preview, false)
})

test('each Mumbai station has a distinct sample with a cover and a searchable line', () => {
  const listings = stationHomes.map((p) => ({
    ...home,
    ...p.details,
    title: p.title,
    locality: p.locality,
    configuration: p.beds + ' BHK',
    listingType: p.sale ? 'sale' : 'rent',
  }))
  assert.equal(listings.length, 20)
  assert.equal(listings.filter((p) => p.listingType === 'rent').length, 10)
  assert.equal(new Set(stationHomes.map((p) => p.photos[0])).size, 20)
  const query = (query, kind = 'all') =>
    findHomes(listings, { ...defaultSearch, query, kind })
  for (const p of listings) {
    const [station, line] = p.landmarks.split(' · ')
    assert.deepEqual(query('near ' + station), [p])
    assert.ok(query(line, p.listingType).includes(p))
  }
  assert.equal(query('Central Line').some((p) => p.locality === 'Mumbai Central'), false)
  assert.equal(query('2 BHK near Andheri station', 'sale').length, 1)
  assert.equal(query('2 BHK near Andheri station', 'rent').length, 0)
})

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
