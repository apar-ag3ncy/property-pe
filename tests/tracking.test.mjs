import assert from 'node:assert/strict'
import test from 'node:test'
import { signIn, startDemo } from './demo.mjs'

test('agents track lease renewals separately from sales and keep dates private', async (t) => {
  const { origin, directory } = await startDemo(t)
  const cookie = await signIn(origin, directory)
  async function api(path, method = 'GET', body, expected = 200) {
    const response = await fetch(origin + '/api/' + path, {
      method,
      headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      redirect: 'error',
    })
    const result = await response.json()
    assert.equal(
      response.status,
      expected,
      [method, path, result.error].join(' '),
    )
    return result.data
  }

  const before = await api('overview')
  const home = (await api('properties')).find(
    (p) =>
      p.listingType === 'rent' &&
      p.availabilityStatus === 'available' &&
      p.publicationStatus === 'published',
  )
  const { id, title, slug, referenceNumber, publicationStatus } = home
  const rental = 'properties/' + id
  const leaseEndDate = '2032-02-29'
  const sale = { title: 'Test sale', listingType: 'sale' }
  await api(
    'properties',
    'POST',
    { ...sale, availabilityStatus: 'rented' },
    422,
  )
  await api(rental, 'PATCH', { availabilityStatus: 'sold' }, 422)
  await api(rental, 'PATCH', { leaseEndDate }, 422)

  const sold = await api(
    'properties',
    'POST',
    { ...sale, availabilityStatus: 'sold' },
    201,
  )
  await api('properties/' + sold.id, 'PATCH', { leaseEndDate }, 422)
  await api(rental, 'PATCH', { availabilityStatus: 'rented', leaseEndDate })
  await api(rental, 'PATCH', { listingType: 'sale' }, 422)
  await api(rental, 'PATCH', { leaseEndDate: '2031-02-29' }, 400)
  assert.equal((await api(rental)).leaseEndDate, leaseEndDate)
  const findHome = (rows) => rows.find((p) => p.id === id)
  assert.equal(findHome(await api('properties')).leaseEndDate, leaseEndDate)

  const tracked = await api('overview')
  assert.equal(tracked.rented, before.rented + 1)
  assert.equal(tracked.sold, before.sold + 1)
  assert.equal(tracked.byType.rent.rented, tracked.rented)
  assert.equal(tracked.byType.sale.sold, tracked.sold)
  assert.equal(tracked.available, before.available - 1)
  assert.equal(findHome(tracked.recent).leaseEndDate, leaseEndDate)
  assert.equal(tracked.rentals.length, tracked.rented)
  assert.deepEqual(findHome(tracked.rentals), {
    id,
    title,
    referenceNumber,
    publicationStatus,
    leaseEndDate,
  })

  assert.equal((await fetch(origin + '/api/overview')).status, 401)
  for (const path of [
    '/api/public/properties',
    '/api/public/properties/' + slug,
    '/p/' + slug,
  ]) {
    const response = await fetch(origin + path, { redirect: 'error' })
    assert.equal(response.status, 200)
    const text = await response.text()
    assert.ok(text.includes(slug), path)
    assert.doesNotMatch(text, /leaseEndDate|lease_end_date|2032-02-29/, path)
  }

  const card = origin + '/api/cards/' + slug + '?format=portrait&social=1'
  const shared = await fetch(card)
  assert.equal(shared.status, 200)
  const tag = shared.headers.get('etag')
  assert.ok(tag)
  await shared.arrayBuffer()
  await api(rental, 'PATCH', { leaseEndDate: null })
  const unchanged = await fetch(card, { headers: { 'if-none-match': tag } })
  assert.equal(
    unchanged.status,
    304,
    'private lease changes must not alter the share card',
  )
  assert.equal(findHome((await api('overview')).rentals).leaseEndDate, null)
  await api(rental, 'PATCH', { leaseEndDate: '2033-02-28' })
  assert.equal((await api(rental)).leaseEndDate, '2033-02-28')
  await api(rental, 'PATCH', { availabilityStatus: 'available' })
  assert.equal((await api(rental)).leaseEndDate, null)
  assert.equal((await api('overview')).rented, before.rented)

  await api(rental, 'PATCH', { availabilityStatus: 'reserved' })
  const held = await api('overview')
  assert.equal(held.reserved, before.reserved + 1)
  assert.equal(held.byType.rent.reserved, before.byType.rent.reserved + 1)
  assert.equal(held.byType.sale.reserved, before.byType.sale.reserved)

  await api(rental, 'PATCH', { availabilityStatus: 'rented', leaseEndDate })
  await api(rental, 'DELETE')
  await api('properties/' + sold.id, 'DELETE')
  const archived = await api('overview')
  assert.equal(archived.sold, before.sold)
  assert.equal(archived.rented, before.rented)
  assert.equal(findHome(archived.rentals), undefined)
})
