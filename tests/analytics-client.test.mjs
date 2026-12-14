import assert from 'node:assert/strict'
import test from 'node:test'
import { isFresh, readTraffic } from '../src/components/broker/read-traffic.ts'

test('switching periods only reuses reports within the two-minute window', () => {
  const report = { asOf: new Date(0).toISOString() }
  assert.equal(isFresh(report, 119999), true)
  assert.equal(isFresh(report, 120000), false)
  assert.equal(isFresh(report, -1), false)
})

test('a dropped connection gets one retry for the selected period', async (t) => {
  let attempts = 0
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, '/api/analytics?period=7d')
    assert.equal(init.credentials, 'same-origin')
    if (++attempts === 1) throw new TypeError('Failed to fetch')
    return Response.json({ data: { period: '7d', ranked: [] } })
  })
  const report = await readTraffic('7d', new AbortController().signal)
  assert.equal(report.period, '7d')
  assert.equal(attempts, 2)
})

test('a stalled report times out twice and returns a recoverable error', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const fetch = t.mock.method(globalThis, 'fetch', (_, { signal }) =>
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  )
  const done = assert.rejects(
    readTraffic('24h', new AbortController().signal),
    /Connection interrupted/,
  )
  t.mock.timers.tick(12000)
  await Promise.resolve()
  t.mock.timers.tick(12000)
  await done
  assert.equal(fetch.mock.callCount(), 2)
})

test('leaving a period aborts the pending request without retrying', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', (_, { signal }) =>
    new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  )
  const controller = new AbortController()
  const request = readTraffic('24h', controller.signal)
  controller.abort()
  await assert.rejects(request, { name: 'AbortError' })
  assert.equal(fetch.mock.callCount(), 1)
})

test('authorization errors are shown once and mismatched periods are rejected', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ error: 'Sign in' }, { status: 401 }),
  )
  const signal = new AbortController().signal
  await assert.rejects(readTraffic('24h', signal), /Sign in/)
  assert.equal(fetch.mock.callCount(), 1)
  fetch.mock.mockImplementation(async () => Response.json({ data: { period: '7d' } }))
  await assert.rejects(readTraffic('24h', signal), /Could not load/)
  assert.equal(fetch.mock.callCount(), 2)
})
