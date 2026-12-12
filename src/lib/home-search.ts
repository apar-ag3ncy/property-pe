import type { HomeSummary } from './presentation'

export const defaultSearch = {
  query: '',
  kind: 'all',
  area: '',
  type: '',
  configuration: '',
  max: '',
  sort: 'featured',
}
export type HomeSearch = typeof defaultSearch

export const sortLabels: Record<string, string> = {
  featured: 'Featured order',
  low: 'Price · low to high',
  high: 'Price · high to low',
  space: 'Largest carpet area',
  views: 'Most viewed',
}

const names: Record<keyof HomeSearch, string> = {
  query: 'q',
  kind: 'listing',
  area: 'area',
  type: 'type',
  configuration: 'config',
  max: 'budget',
  sort: 'sort',
}
const fields = Object.keys(names) as (keyof HomeSearch)[]

export function sortOptions(kind: string) {
  const keys = Object.keys(sortLabels)
  // Comparing a monthly rent with an asking price gives a misleading order.
  return kind === 'all' ? keys.filter((k) => k !== 'low' && k !== 'high') : keys
}

export function searchFromParams(params: Pick<URLSearchParams, 'get'>) {
  const value = { ...defaultSearch }
  for (const key of fields) {
    const entry = params.get(names[key])
    if (entry) value[key] = entry.slice(0, 160)
  }
  if (!['sale', 'rent'].includes(value.kind)) value.kind = 'all'
  if (!sortOptions(value.kind).includes(value.sort)) value.sort = 'featured'
  if (value.kind === 'all' || !/^[1-9]\d{0,11}$/.test(value.max)) value.max = ''
  return value
}

export function setSearchParams(params: URLSearchParams, value: HomeSearch) {
  for (const key of fields) {
    if (value[key] === defaultSearch[key]) params.delete(names[key])
    else params.set(names[key], value[key])
  }
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '')
}

const typeKeywords: Record<string, string> = {
  apartment: 'apartments flats homes',
  'independent-house': 'independent houses homes',
  villa: 'villas homes',
  office: 'offices',
  shop: 'shops',
  land: 'plots',
}

function searchTerms(text: string) {
  const words = text
    .replace(/\b(mumbai\s+central|(?:western|central|harbour)\s+line)\b/gi, normalize)
    .replace(/(\d+)[\s-]*bhks?\b/gi, '$1bhk')
    .split(/\s+/)
    .map(normalize)
    .filter(Boolean)
  const terms = words.filter(
    (word) => !['in', 'at', 'for', 'a', 'an', 'to', 'near'].includes(word),
  )
  return terms.length ? terms : words
}

export function findHomes(homes: HomeSummary[], filters: HomeSearch) {
  const { query, kind, type, area, configuration, max, sort } = filters
  const terms = searchTerms(query)
  const result = homes.filter((p) => {
    if (kind !== 'all' && kind !== p.listingType) return false
    if (area && area !== p.locality) return false
    if (type && type !== p.propertyType) return false
    if (configuration && configuration !== p.configuration) return false
    if (
      max &&
      (p.price == null ||
        p.priceDisplayType === 'on-request' ||
        p.price > Number(max))
    )
      return false
    if (!terms.length) return true
    const text = [
      p.title,
      p.locality,
      p.landmarks ?? '',
      p.city,
      p.configuration,
      p.propertyType,
      typeKeywords[p.propertyType] ?? '',
      p.listingType === 'sale' ? 'buy sale' : 'rent rentals lease',
    ].map(normalize)
    return terms.every((term) =>
      /^\d+bhk$/.test(term)
        ? normalize(p.configuration || p.title)
            .match(/\d+bhk/g)
            ?.includes(term)
        : text.some((field) => field.includes(term)),
    )
  })
  if (sort === 'featured')
    result.sort(
      (a, b) =>
        Number(b.availabilityStatus === 'available') -
        Number(a.availabilityStatus === 'available'),
    )
  if (sort === 'views') result.sort((a, b) => b.viewCount - a.viewCount)
  if (sort === 'space')
    result.sort((a, b) => (b.carpetArea ?? 0) - (a.carpetArea ?? 0))
  if (sort === 'low' || sort === 'high') {
    result.sort((a, b) => {
      const hidden = (p: HomeSummary) =>
        p.price == null || p.priceDisplayType === 'on-request'
      if (hidden(a) || hidden(b)) return Number(hidden(a)) - Number(hidden(b))
      return (sort === 'low' ? 1 : -1) * (Number(a.price) - Number(b.price))
    })
  }
  return result
}
