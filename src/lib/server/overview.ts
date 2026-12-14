import type { Property } from './types'
import type { Row } from './store'

// The caller supplies rows for a single agency. Only counts leave the server.
export function summarisePortfolio(
  records: Row[],
  leads: Row[],
  visits: Row[],
  events: Row[],
  type?: Property['listingType'],
) {
  const inventory = type
    ? records.filter((r) => r.listingType === type)
    : records
  const ids = new Set(inventory.map((r) => r.id))
  const belongs = (row: Row) => !type || ids.has(String(row.propertyId))
  const active = inventory.filter((r) => r.publicationStatus !== 'archived')
  const published = active.filter((r) => r.publicationStatus === 'published')
  const enquiries = leads.filter(belongs).length
  const requests = visits.filter(belongs).length
  const totals = new Map<string, number>([
    ['enquiry', enquiries],
    ['site-visit', requests],
  ])
  const viewed = new Set<string>()
  for (const event of events) {
    if (!belongs(event)) continue
    const key = String(event.eventType)
    if (key === 'view') viewed.add(String(event.propertyId))
    totals.set(key, (totals.get(key) ?? 0) + 1)
  }
  return {
    total: active.length,
    published: published.length,
    viewed: published.filter((r) => viewed.has(r.id)).length,
    available: active.filter((p) => p.availabilityStatus === 'available')
      .length,
    reserved: active.filter((p) => p.availabilityStatus === 'reserved').length,
    sold: active.filter((p) => p.availabilityStatus === 'sold').length,
    rented: active.filter((p) => p.availabilityStatus === 'rented').length,
    enquiries,
    visits: requests,
    events: [...totals].map(([type, count]) => ({ type, count })),
  }
}

export type PortfolioStats = ReturnType<typeof summarisePortfolio>
