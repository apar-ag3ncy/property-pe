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
    const amenities = main.match(/<section\b[^>]*aria-labelledby="amenities-title"[^>]*>(.*?)<\/section>/s)?.[1]
    if (amenities) {
      assert.ok(main.indexOf(amenities) < main.indexOf('About this property'))
      for (const item of amenities.matchAll(/<li\b[^>]*>(.*?)<\/li>/gs)) {
        assert.match(item[1], /<svg\b[^>]*aria-hidden="true"/)
        if (!item[1].includes('Shared workshop'))
          assert.doesNotMatch(item[1], /lucide-check\b/)
      }
    }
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

  const features = await change({
    parking: '2 fixed spaces',
    amenities: [
      'Car parking', 'Visitor parking', 'Sports courts', 'Landscaped gardens',
      'Jogging and cycling track', 'Sky deck', '  sky  DECK  ', 'Mini theatre',
    ],
  })
  assert.match(features, /Amenities .*Sports courts .*Landscaped gardens .*Jogging and cycling track/)
  assert.match(features, /Mini theatre/)
  assert.equal(features.match(/sky deck/gi)?.length, 1)
  assert.doesNotMatch(features, /Car parking/)
  assert.match(features, /Visitor parking/)
  assert.match(features, /2 fixed parking spaces/)

  const sparse = await change({
    amenities: [],
    parking: '',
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

test('Explore and every listing map link open the same saved place', async (t) => {
  const { origin, directory } = await startDemo(t)
  const slug = 'palm-court-1001'
  const cookie = await signIn(origin, directory)
  const listing = await fetch(origin + '/api/public/properties/' + slug)
  const { data } = await listing.json()
  const mapsUrl =
    'https://www.google.com/maps/search/?api=1&query=Palm+Court%2C+Mumbai&query_place_id=ChIJExample'
  async function update(fields, status = 200) {
    const response = await fetch(origin + '/api/properties/' + data.id, {
      method: 'PATCH',
      redirect: 'error',
      headers: { origin, cookie, 'content-type': 'application/json' },
      body: JSON.stringify(fields),
    })
    assert.equal(response.status, status)
  }
  await update({ mapsUrl: 'https://example.org/maps' }, 400)
  const wing = 'https://www.google.com/maps/search/?api=1&query=Palm+Court+Wing+B'
  await update({
    mapsUrl,
    latitude: 19.1,
    longitude: 72.9,
    description: `[Wing B](${wing}) [Unrelated](https://example.org/maps)`,
  })
  await update({ negotiable: !data.negotiable })

  async function anchors(path) {
    const response = await fetch(origin + path, { redirect: 'error' })
    assert.equal(response.status, 200)
    const html = (await response.text()).replace(/<script\b[^>]*>.*?<\/script>/gs, '')
    return html.match(/<a\b[^>]*>/g) ?? []
  }
  function href(links, attribute) {
    const link = links.find((a) => a.includes(attribute))
    assert.ok(link, 'Missing ' + attribute)
    return link.match(/\bhref="([^"]*)"/)?.[1].replaceAll('&amp;', '&')
  }
  const explore = await anchors('/?view=map&home=' + slug)
  assert.equal(href(explore, 'class="area-map-directions"'), mapsUrl)
  assert.equal(href(explore, 'class="area-map-open"'), mapsUrl)
  assert.equal(href(explore, 'class="area-map-rates"'), '/p/' + slug + '#rates')
  const detail = await anchors('/p/' + slug)
  assert.ok(detail.some((a) => a.replaceAll('&amp;', '&').includes(wing)))
  assert.ok(!detail.some((a) => a.includes('example.org/maps')))
  for (const variant of ['photo', 'locality', 'address']) {
    assert.equal(href(detail, 'data-map-link="' + variant + '"'), mapsUrl)
  }
})
