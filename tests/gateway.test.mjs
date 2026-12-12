import assert from 'node:assert/strict'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { after, test } from 'node:test'

const project = 'https://test-project.invalid'
const address = project + '/functions/v1/property-pe-api/'
const token = randomBytes(32).toString('hex')
const env = {
  SUPABASE_URL: project,
  SUPABASE_SERVICE_ROLE_KEY: randomBytes(32).toString('hex'),
  PROPERTY_PE_EDGE_TOKEN_HASH: createHash('sha256').update(token).digest('hex'),
}

let handler
const previous = globalThis.Deno
globalThis.Deno = {
  env: { get: (name) => env[name] },
  serve: (handle) => { handler = handle },
}
await import('../supabase/functions/property-pe-api/index.ts')
after(() => {
  if (previous) globalThis.Deno = previous
  else delete globalThis.Deno
})

function call(path, options = {}) {
  const { headers, ...init } = options
  return handler(new Request(address + path, {
    ...init,
    headers: { 'x-pp-token': token, ...headers },
  }))
}

test('the gateway rejects unauthenticated requests and out-of-scope resources', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('Unexpected upstream request')
  })
  for (const value of ['', 'a'.repeat(64)]) {
    const response = await call('rest/v1/properties', { headers: { 'x-pp-token': value } })
    assert.equal(response.status, 403)
  }
  for (const path of [
    'auth/v1/admin/users',
    'rest/v1/users',
    'rest/v1/rpc/unrelated',
    'rest/v1/pp_admin_passwords',
    'rest/v1/properties?select=*,unrelated(*)',
    'rest/v1/properties?select=*&select=unrelated(*)',
    'storage/v1/object/another-bucket/photo.jpg',
  ]) assert.equal((await call(path)).status, 403)
  assert.equal((await call('rest/v1/projects?id=eq.1', { method: 'DELETE' })).status, 403)
  assert.equal(upstream.mock.callCount(), 0)
})

test('queries only touch isolated tables, with backend-only headers', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, { headers, redirect }) => {
    assert.equal(url, project + '/rest/v1/pp_properties?select=*&order=id.asc')
    assert.equal(headers.get('apikey'), env.SUPABASE_SERVICE_ROLE_KEY)
    assert.equal(headers.get('authorization'), 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY)
    assert.equal(headers.get('accept-profile'), null)
    assert.equal(headers.get('x-pp-token'), null)
    assert.equal(redirect, 'error')
    return Response.json([], { headers: { 'x-private': 'internal' } })
  })
  const result = await call('rest/v1/properties?select=*&order=id.asc', {
    headers: { 'accept-profile': 'auth', authorization: 'Bearer user' },
  })
  assert.equal(result.headers.get('x-private'), null)
  assert.deepEqual(await result.json(), [])
})

test('photo paths are scoped to the isolated bucket and reject broad deletion', async (t) => {
  const key = [randomUUID(), randomUUID(), 'images', randomUUID() + '.jpg'].join('/')
  const base = 'storage/v1/object/property-media'
  const upstream = t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, project + '/storage/v1/object/property-pe-media/' + key)
    return new Response('photo')
  })
  assert.equal(await (await call(base + '/' + key)).text(), 'photo')
  const result = await call(base, { method: 'DELETE', body: JSON.stringify({ prefixes: [''] }) })
  assert.equal(result.status, 403)
  assert.equal(upstream.mock.callCount(), 1)
})
