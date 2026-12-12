// Deploy with verify_jwt=false. Only the server-held, random gateway token authenticates
// this function. Store its SHA-256 digest as a function secret or substitute at deploy.
const tokenDigest = Deno.env.get('PROPERTY_PE_EDGE_TOKEN_HASH') || '__PROPERTY_PE_EDGE_TOKEN_SHA256__'
const project = Deno.env.get('SUPABASE_URL')!
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const methods = new Map<string, string[]>([
  ['agencies', ['GET', 'PATCH']],
  ['profiles', ['GET']],
  ['developers', ['GET', 'POST', 'PATCH', 'DELETE']],
  ['projects', ['GET', 'POST', 'PATCH', 'DELETE']],
  ['properties', ['GET', 'POST', 'PATCH']],
  ['property_media', ['GET', 'POST', 'PATCH', 'DELETE']],
  ['enquiries', ['GET', 'POST', 'PATCH']],
  ['site_visits', ['GET', 'POST', 'PATCH']],
  ['property_events', ['GET', 'POST']],
  ['broker_sessions', ['GET', 'POST', 'DELETE']],
  ['pp_property_view_counts', ['GET']],
  ['pp_admin_passwords', ['GET']],
  ['rpc/pp_consume_limit', ['POST']],
])

const uuid = '[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}'
const mediaKey = new RegExp('^' + uuid + '/' + uuid +
  '/(?:images|floor-plans|registration|documents)/' + uuid + '\\.(jpg|png|pdf)$')
const blocked = () => Response.json({ message: 'Unavailable' }, { status: 403 })

async function authorized(request: Request) {
  const token = request.headers.get('x-pp-token') || ''
  if (token.length < 32 || token.length > 256 || !/^[0-9a-f]{64}$/.test(tokenDigest)) return false
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  const digest = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('')
  return digest === tokenDigest
}

// Never allow joins, cross-schema profiles, arbitrary functions, external URLs
// or forwarded credentials. Our server uses simple filters and one fixed RPC.
function allowedQuery(table: string, method: string, query: URLSearchParams) {
  const select = query.get('select')
  if (table === 'pp_admin_passwords' &&
    (select !== 'password_hash' || !new RegExp('^eq\\.' + uuid + '$').test(query.get('user_id') || ''))) return false
  if (method === 'DELETE' || method === 'PATCH') {
    if (table === 'broker_sessions') {
      if (!query.has('token_hash')) return false
    } else if (!query.has('id') || (table !== 'agencies' && !query.has('agency_id'))) return false
  }
  for (const [key, value] of query) {
    if (query.getAll(key).length !== 1) return false
    if (key === 'select' && ['*', 'user_id', 'password_hash', 'id'].includes(value)) continue
    if (key === 'order' && value === 'id.asc') continue
    if ((key === 'offset' || key === 'limit') && /^\d+$/.test(value)) continue
    if (key === 'expires_at' && value.startsWith('gt.')) continue
    if (['id', 'agency_id', 'property_id', 'project_id', 'developer_id', 'email', 'token_hash',
      'user_id', 'publication_status', 'slug', 'kind', 'storage_path'].includes(key) &&
      (value.startsWith('eq.') || (method === 'GET' && value.startsWith('in.(')))) continue
    return false
  }
  return true
}

Deno.serve(async (request: Request) => {
  if (!await authorized(request) || !project || !service) return blocked()
  const url = new URL(request.url)
  const path = url.pathname.replace(/^\/(?:functions\/v1\/)?property-pe-api\//, '')
  const method = request.method
  const headers = new Headers({ apikey: service, Authorization: 'Bearer ' + service })
  const storage = 'storage/v1/object/property-media'
  const bucket = '/storage/v1/object/property-pe-media'
  let target: string
  let body: BodyInit | null = request.body
  if (path.startsWith('rest/v1/')) {
    const table = path.slice('rest/v1/'.length)
    if (!methods.get(table)?.includes(method) || !allowedQuery(table, method, url.searchParams)) return blocked()
    const name = table.startsWith('pp_') || table.startsWith('rpc/') ? table : 'pp_' + table
    target = '/rest/v1/' + name + url.search
    headers.set('Content-Type', 'application/json')
    if (request.headers.get('accept') === 'application/vnd.pgrst.object+json')
      headers.set('Accept', 'application/vnd.pgrst.object+json')
    if (request.headers.get('prefer')?.includes('return=representation'))
      headers.set('Prefer', 'return=representation')
  } else if (path === storage && method === 'DELETE') {
    const files = await request.json().catch(() => null)
    if (!Array.isArray(files?.prefixes) || files.prefixes.length !== 1 ||
        typeof files.prefixes[0] !== 'string' || !mediaKey.test(files.prefixes[0])) return blocked()
    target = bucket
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify({ prefixes: files.prefixes })
  } else if (path.startsWith(storage + '/') && (method === 'POST' || method === 'GET')) {
    const key = path.slice(storage.length + 1)
    if (!mediaKey.test(key)) return blocked()
    target = bucket + '/' + key
    if (method === 'POST') {
      const type = request.headers.get('content-type') || ''
      if (!['image/jpeg', 'image/png', 'application/pdf'].includes(type)) return blocked()
      headers.set('Content-Type', type)
      headers.set('x-upsert', 'false')
    }
  } else return blocked()
  const response = await fetch(project + target, { method, headers, body, redirect: 'error' })
  const result = new Headers({ 'Cache-Control': 'private, no-store' })
  const contentType = response.headers.get('content-type')
  if (contentType) result.set('Content-Type', contentType)
  return new Response(response.body, { status: response.status, headers: result })
})
