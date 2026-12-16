import assert from 'node:assert/strict'
import test from 'node:test'
import { isGoogleMapsUrl, summary } from '../src/lib/presentation.ts'

const pin = { latitude: 19.1, longitude: 72.9 }

test('public summaries retain the saved Maps destination independently of the pin', () => {
  for (const mapsUrl of [
    'https://www.google.com/maps/search/?api=1&query=A%26B%2C+Mumbai&query_place_id=ChIJExample',
    'https://www.google.co.in/maps/place/Example/@19.2,72.8,17z/data=!3d19.1!4d72.9',
    'https://maps.google.com/?cid=123',
    'https://maps.app.goo.gl/Example',
    'https://goo.gl/maps/Example',
  ]) {
    const home = summary({ ...pin, mapsUrl, leaseEndDate: '2030-01-01' })
    assert.equal(home.mapsUrl, mapsUrl)
    assert.equal(home.latitude, pin.latitude)
    assert.equal(home.longitude, pin.longitude)
    assert.ok(!('leaseEndDate' in home))
    assert.equal(summary({ mapsUrl }).mapsUrl, mapsUrl)
  }
})

test('unsafe or malformed legacy links fall back to the listing pin', () => {
  for (const mapsUrl of [
    '',
    'broken',
    'javascript:alert(1)',
    'http://www.google.com/maps/place/Example',
    'https://www.google.com.evil.example/maps/place/Example',
    'https://user:pass@www.google.com/maps/place/Example',
    'https://www.google.com:8080/maps/place/Example',
    'https://www.google.com/url?q=https://example.org',
    'https://maps.google.com/url?q=https://example.org',
  ]) {
    assert.equal(isGoogleMapsUrl(mapsUrl), false, mapsUrl)
    const url = new URL(summary({ ...pin, mapsUrl }).mapsUrl)
    assert.equal(url.origin, 'https://www.google.com')
    assert.equal(url.pathname, '/maps/search/')
    assert.equal(url.searchParams.get('query'), '19.1,72.9')
  }
})

test('an incomplete pin uses the whole public address without inventing a point', () => {
  const home = summary({
    latitude: 19.1,
    longitude: null,
    address: 'Wings A & B',
    locality: 'Borivali East',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400066',
  })
  assert.equal(
    new URL(home.mapsUrl).searchParams.get('query'),
    'Wings A & B, Borivali East, Mumbai, Maharashtra, 400066',
  )
  assert.equal(summary({}).mapsUrl, '')
})
