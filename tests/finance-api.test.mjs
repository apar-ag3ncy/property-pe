import assert from 'node:assert/strict'
import test from 'node:test'
import { signIn, startDemo } from './demo.mjs'

test('only agents can set a valid annual interest rate for each listing', async (t) => {
  const { origin, directory } = await startDemo(t)
  let cookie
  async function api(path, method = 'GET', body, expected = 200) {
    const headers = { origin, 'content-type': 'application/json' }
    if (cookie && !path.startsWith('public/')) headers.cookie = cookie
    const response = await fetch(origin + '/api/' + path, {
      method,
      headers,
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

  const published = 'public/properties/palm-court-1001'
  const before = await api(published)
  const owned = 'properties/' + before.id
  assert.equal(before.annualInterestPercent, 8)
  await api(owned, 'PATCH', { annualInterestPercent: 9 }, 401)

  cookie = await signIn(origin, directory)
  for (const annualInterestPercent of [0, -1, 100.01, 8.123, '8.75', null]) {
    await api(owned, 'PATCH', { annualInterestPercent }, 400)
  }
  assert.equal((await api(owned)).annualInterestPercent, 8)

  const updated = await api(owned, 'PATCH', { annualInterestPercent: 8.75 })
  assert.equal(updated.annualInterestPercent, 8.75)
  assert.notEqual(updated.cardVersion, before.cardVersion)
  await api(owned, 'PATCH', { negotiable: !updated.negotiable })
  assert.equal((await api(owned)).annualInterestPercent, 8.75)
  assert.equal((await api(published)).annualInterestPercent, 8.75)
  assert.equal(
    (await api('public/properties/the-courtyard-1003')).annualInterestPercent,
    8,
  )

  const draft = await api(
    'properties',
    'POST',
    {
      title: 'Test sale',
      listingType: 'sale',
      annualInterestPercent: 0.01,
    },
    201,
  )
  assert.equal(draft.annualInterestPercent, 0.01)
  const maximum = await api('properties/' + draft.id, 'PATCH', {
    annualInterestPercent: 100,
  })
  assert.equal(maximum.annualInterestPercent, 100)
})
