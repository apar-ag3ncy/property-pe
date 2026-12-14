import { z } from 'zod'
import type { Property } from './types'

export const periodSchema = z.enum(['24h', '7d'])
type Period = z.infer<typeof periodSchema>
type Listing = Pick<
  Property,
  | 'id'
  | 'agencyId'
  | 'publicationStatus'
  | 'slug'
  | 'title'
  | 'listingType'
  | 'locality'
  | 'city'
  | 'coverUrl'
>

export const analyticsConfig = z.object({
  account: z.string().regex(/^[a-f0-9]{32}$/i),
  site: z.string().regex(/^[a-f0-9]{32}$/i),
  token: z.string().trim().min(1),
})
type Config = z.infer<typeof analyticsConfig>

const metric = z.number().finite().nonnegative()
const page = z.object({
  dimensions: z.object({ requestPath: z.string() }),
  count: metric,
  sum: z.object({ visits: metric }),
})
const responseSchema = z.object({
  errors: z.array(z.unknown()).max(0).nullish(),
  data: z.object({
    viewer: z.object({
      accounts: z.array(z.object({ pages: z.array(page) })).length(1),
    }),
  }),
})

const query = `query PropertyTraffic($account: String!, $filter: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      pages: rumPageloadEventsAdaptiveGroups(limit: 100, filter: $filter) {
        dimensions { requestPath }
        count
        sum { visits }
      }
    }
  }
}`

async function fetchPages(config: Config, period: Period, paths: string[]) {
  const end = Math.floor(Date.now() / 1000) * 1000
  const start = end - (period === '7d' ? 7 : 1) * 86400000
  const counts = new Map<string, { views: number; visits: number }>()
  // One group per exact path. Keep each batch within the query limit so a
  // low-traffic property can never be dropped by a top-N query.
  const signal = AbortSignal.timeout(10000)
  for (let i = 0; i < paths.length; i += 100) {
    const batch = paths.slice(i, i + 100)
    const filter = {
      siteTag: config.site,
      requestHost: 'property-pe-tau.vercel.app',
      bot: 0,
      datetime_geq: new Date(start).toISOString(),
      datetime_lt: new Date(end).toISOString(),
      requestPath_in: batch,
    }
    const res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + config.token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        variables: { account: config.account, filter },
      }),
      cache: 'no-store',
      redirect: 'error',
      signal,
    })
    if (!res.ok) throw new Error('Analytics request failed')
    const payload = responseSchema.parse(await res.json())
    for (const row of payload.data.viewer.accounts[0].pages) {
      const path = row.dimensions.requestPath
      if (batch.includes(path))
        counts.set(path, { views: row.count, visits: row.sum.visits })
    }
  }
  return { counts, asOf: new Date(end).toISOString() }
}

// Only cache counts, never listing data or credentials. A change in publication
// or ownership changes the path set. Concurrent reads share one request.
const cache = new Map<
  string,
  {
    until: number
    result: ReturnType<typeof fetchPages>
  }
>()

export async function propertyTraffic(
  config: Config,
  period: Period,
  agencyId: string,
  properties: Listing[],
  includePublicPages: boolean,
) {
  const listings = properties.filter(
    (p) =>
      p.agencyId === agencyId && p.publicationStatus === 'published' && p.slug,
  )
  const paths = listings.map((p) => '/p/' + p.slug)
  if (includePublicPages) paths.push('/', '/saved', '/visits')
  paths.sort()
  const key = JSON.stringify([
    config.account,
    config.site,
    agencyId,
    period,
    paths,
  ])
  let entry = cache.get(key)
  if (!entry || entry.until <= Date.now()) {
    const result = fetchPages(config, period, paths)
    entry = { until: Date.now() + 120000, result }
    if (cache.size >= 32) cache.delete(cache.keys().next().value!)
    cache.set(key, entry)
    result.catch(() => {
      if (cache.get(key)?.result === result) cache.delete(key)
    })
  }
  const { counts, asOf } = await entry.result
  const ranked = listings
    .map(({ id, slug, title, listingType, locality, city, coverUrl }) => ({
      id,
      title,
      listingType,
      locality,
      city,
      coverUrl,
      views: counts.get('/p/' + slug)?.views ?? 0,
    }))
    .sort((a, b) => b.views - a.views || a.title.localeCompare(b.title))

  const totals = { views: 0, visits: 0 }
  for (const count of counts.values()) {
    totals.views += count.views
    totals.visits += count.visits
  }
  return {
    asOf,
    period,
    publicPages: includePublicPages ? totals : null,
    ranked,
  }
}

export type TrafficReport = Awaited<ReturnType<typeof propertyTraffic>>
