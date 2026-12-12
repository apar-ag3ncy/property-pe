import 'server-only'

// Vercel integrations can supply either the current Supabase keys or legacy JWTs.
export function supabaseConfig() {
  return {
    url: process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
    authKey:
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceKey:
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
    edgeToken: process.env.PROPERTY_PE_EDGE_TOKEN,
  }
}

export const adminUsername = 'propertype'

// For projects that keep their service key inside a Supabase Edge Function.
// The opaque token is sent only to the fixed function on the configured origin.
export function gatewayFetch(project: string, token: string): typeof fetch {
  const { origin } = new URL(project)
  return async (input, init) => {
    const request = new Request(input, init)
    const url = new URL(request.url)
    if (url.origin !== origin || !/^\/(rest|storage)\/v1\//.test(url.pathname))
      throw new Error('Unexpected Supabase request')
    const destination =
      origin + '/functions/v1/property-pe-api' + url.pathname + url.search
    const headers = new Headers(request.headers)
    headers.set('x-pp-token', token)
    return fetch(new Request(destination, request), {
      headers,
      cache: 'no-store',
      redirect: 'error',
    })
  }
}
