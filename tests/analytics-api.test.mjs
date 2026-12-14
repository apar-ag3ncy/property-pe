import assert from 'node:assert/strict'
import test from 'node:test'
import { signIn, startDemo } from './demo.mjs'

test('analytics requires an agent and never substitutes demo views for missing Cloudflare data', async (t) => {
  const { origin, directory } = await startDemo(t)
  const analytics = origin + '/api/analytics'
  const anonymous = await fetch(analytics, { redirect: 'error' })
  assert.equal(anonymous.status, 401)

  const cookie = await signIn(origin, directory)
  const get = (url) => fetch(url, { headers: { cookie }, redirect: 'error' })

  const invalid = await get(analytics + '?period=invalid')
  assert.equal(invalid.status, 400)

  const unavailable = await get(analytics)
  assert.equal(unavailable.status, 503)
  const body = await unavailable.json()
  assert.deepEqual(Object.keys(body), ['error'])
  assert.ok(typeof body.error === 'string' && body.error.length > 0)

  const overview = await get(origin + '/api/overview')
  assert.equal(overview.status, 200)
  const { data } = await overview.json()
  assert.ok(data.published > 0)
  assert.ok(Array.isArray(data.events))
  assert.ok(Array.isArray(data.recent))
})
