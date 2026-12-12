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

export function searchFromParams(params: Pick<URLSearchParams, 'get'>) {
  const value = { ...defaultSearch }
  for (const key of fields) {
    const entry = params.get(names[key])
    if (entry) value[key] = entry.slice(0, 160)
  }
  if (!['sale', 'rent'].includes(value.kind)) value.kind = 'all'
  if (!Object.hasOwn(sortLabels, value.sort)) value.sort = 'featured'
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

export function findHomes(homes: HomeSummary[], filters: HomeSearch) {
  const { query, kind, type, area, configuration, max, sort } = filters
  const terms = query.split(/\s+/).map(normalize).filter(Boolean)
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
      p.city,
      p.configuration,
      p.propertyType,
      p.listingType === 'sale' ? 'buy sale' : 'rent',
    ].map(normalize)
    return terms.every((term) => text.some((field) => field.includes(term)))
  })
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
