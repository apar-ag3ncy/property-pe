import assert from 'node:assert/strict'
import test from 'node:test'
import { signIn, startDemo } from './demo.mjs'

test('Indigo Flat shows listing facts and directions without opening panels', async (t) => {
  const { origin, directory } = await startDemo(t)
  const slug = 'indigo-flat-1006'
  async function listing() {
    const response = await fetch(origin + '/p/' + slug, { redirect: 'error' })
    assert.equal(response.status, 200)
    // Only inspect rendered markup, excluding Next's serialized page data.
    const html = (await response.text()).replace(
      /<script\b[^>]*>.*?<\/script>/gs,
      '',
    )
    const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)?.[1]
    assert.ok(main, 'Expected a public listing')
    assert.match(main, /\bid="rates"/)
    assert.doesNotMatch(main, /<details\b/)
    assert.match(main, /<a\b[^>]*href="https:\/\/www\.google\.com\/maps\//)
    return main.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
  }

  const facts = await listing()
  assert.match(facts, /2 bedrooms/)
  assert.match(facts, /2 bathrooms/)
  assert.match(facts, /1 balcony\b/)
  assert.match(facts, /1 parking space/)
  assert.equal(facts.match(/\bparking\b/gi)?.length, 1)
  assert.match(facts, /Lift/i)
  assert.match(facts, /Security/i)
  assert.match(facts, /Play area/i)
  assert.match(facts, /Ghatkopar station/i)
  assert.match(facts, /RERA/i)
  assert.match(facts, /Unverified/i)
  assert.match(facts, /₹57,000/)
  assert.match(facts, /₹83\b/) // Monthly rent divided by 686 sq ft.

  const cookie = await signIn(origin, directory)
  const home = await fetch(origin + '/api/public/properties/' + slug)
  assert.equal(home.status, 200)
  const { data } = await home.json()
  async function change(fields) {
    const response = await fetch(origin + '/api/properties/' + data.id, {
      method: 'PATCH',
      redirect: 'error',
      headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(fields),
    })
    assert.equal(response.status, 200)
    return listing()
  }
  const hidden = await change({
    priceDisplayType: 'on-request',
    maintenanceCharges: 0,
    balconies: 0,
    parking: '',
    amenities: ['Parking', 'Shared workshop'],
  })
  assert.match(hidden, /Price on request/i)
  assert.doesNotMatch(hidden, /₹57,000|₹83\b/)
  assert.match(hidden, /₹0\b/)
  assert.match(hidden, /0 balconies/)
  assert.match(hidden, /Parking/)
  assert.match(hidden, /Shared workshop/)

  const sparse = await change({
    amenities: [],
    maintenanceCharges: null,
    balconies: null,
    bedrooms: null,
    bathrooms: null,
    furnishingStatus: '',
    constructionStatus: '',
    floorNumber: null,
    totalFloors: null,
    reraStatus: '',
  })
  assert.doesNotMatch(sparse, /Amenities|Maintenance|balconies|bathrooms/i)
  assert.match(sparse, /Project RERA Unverified/)
  assert.match(sparse, /PP-1006/)
})
