import assert from 'node:assert/strict'
import test from 'node:test'
import { propertyTraffic } from '../src/lib/server/cloudflare.ts'

const config = { account: 'a'.repeat(32), site: 'b'.repeat(32), token: 'test-only' }
const listing = (slug, overrides) => ({
  id: slug, slug, title: slug, listingType: 'rent',
  agencyId: 'ours', publicationStatus: 'published', ...overrides,
})
const page = (requestPath, count, visits = 1) => ({
  dimensions: { requestPath }, count, sum: { visits },
})
const response = (pages, errors = null) =>
  Response.json({ data: { viewer: { accounts: [{ pages }] } }, errors })

test('rankings match published agency paths and keep site totals exclusive to admins', async (t) => {
  const listings = [
    listing('beta'), listing('gamma'), listing('alpha'), listing('new'),
    listing('foreign', { agencyId: 'theirs' }),
    listing('draft', { publicationStatus: 'draft' }),
    listing('old', { publicationStatus: 'archived' }),
  ]
  const filters = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://api.cloudflare.com/client/v4/graphql')
    assert.equal(init.headers.Authorization, 'Bearer ' + config.token)
    const { account, filter } = JSON.parse(init.body).variables
    assert.equal(account, config.account)
    filters.push(filter)
    return response([
      page('/p/beta', 3), page('/p/gamma', 9, 4), page('/p/alpha', 3, 2),
      page('/', 12, 7), page('/saved', 4), page('/visits', 2),
      page('/p/foreign', 100), page('/p/draft', 100), page('/p/old', 100),
      page('/login', 100), page('/p/beta/extra', 100),
    ])
  })

  const report = (period, admin) => propertyTraffic(config, period, 'ours', listings, admin)
  const agent = await report('24h', false)
  assert.equal(agent.publicPages, null)
  assert.deepEqual(agent.ranked.map(p => [p.id, p.views]), [
    ['gamma', 9], ['alpha', 3], ['beta', 3], ['new', 0],
  ])
  const admin = await report('24h', true)
  assert.deepEqual(admin.publicPages, { views: 33, visits: 16 })
  assert.deepEqual(admin.ranked, agent.ranked)
  await report('7d', true)
  const paths = ['/p/alpha', '/p/beta', '/p/gamma', '/p/new']
  assert.equal(filters.length, 3)
  for (const [i, filter] of filters.entries()) {
    assert.equal(filter.siteTag, config.site)
    assert.equal(filter.requestHost, 'property-pe-tau.vercel.app')
    assert.equal(filter.bot, 0)
    assert.deepEqual(filter.requestPath_in, i ? ['/', ...paths, '/saved', '/visits'] : paths)
    const duration = Date.parse(filter.datetime_lt) - Date.parse(filter.datetime_geq)
    assert.equal(duration, (i === 2 ? 7 : 1) * 86400000)
  }
})

test('concurrent reads share batches of up to 100 paths and retain fresh titles', async (t) => {
  const homes = Array.from({ length: 101 }, (_, i) => listing('home-' + i))
  const batches = []
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    const paths = JSON.parse(init.body).variables.filter.requestPath_in
    batches.push(paths)
    return response(paths.map(path => page(path, 1)))
  })
  const report = listings => propertyTraffic(config, '7d', 'ours', listings, false)
  const [first, second] = await Promise.all([report(homes), report(homes.toReversed())])
  assert.deepEqual(first.ranked, second.ranked)
  assert.equal(first.ranked.filter(p => p.views === 1).length, homes.length)
  homes[0].title = 'Updated'
  assert.equal((await report(homes)).ranked.find(p => p.id === 'home-0').title, 'Updated')
  assert.deepEqual(batches.map(batch => batch.length), [100, 1])
})

test('HTTP 200 GraphQL errors and malformed data never become empty or cached reports', async (t) => {
  const replies = [
    response([], [{ message: 'Permission denied' }]),
    response([page('/p/retry', null)]),
    response([page('/p/retry', 5)]),
  ]
  t.mock.method(globalThis, 'fetch', async () => replies.shift())
  const read = () => propertyTraffic(config, '24h', 'ours', [listing('retry')], false)
  await assert.rejects(read())
  await assert.rejects(read())
  assert.equal((await read()).ranked[0].views, 5)
})
