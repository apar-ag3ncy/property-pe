import type { Property } from './server/types'

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })
export function rupees(value: number) {
  if (value >= 10000000) return '₹' + number.format(value / 10000000) + ' Cr'
  if (value >= 100000) return '₹' + number.format(value / 100000) + ' L'
  return '₹' + number.format(value)
}
export function priceLabel(
  p: Pick<Property, 'price' | 'priceDisplayType' | 'listingType'>,
) {
  if (p.price == null || p.priceDisplayType === 'on-request')
    return 'Price on request'
  return (
    (p.priceDisplayType === 'starting-from' ? 'From ' : '') +
    rupees(p.price) +
    (p.listingType === 'rent' ? '/mo' : '')
  )
}

type ListingPrice = Pick<Property, 'price' | 'priceDisplayType' | 'listingType'>
export const defaultLoanTerms = {
  downPaymentPercent: 60,
  annualInterestPercent: 8,
  loanYears: 20,
}
export function loanTermsLabel({
  downPaymentPercent,
  annualInterestPercent,
  loanYears,
} = defaultLoanTerms) {
  return `${downPaymentPercent}% down · ${annualInterestPercent}% p.a. · ${loanYears} years`
}
export const emiAssumptionsLabel = loanTermsLabel()

export function emiEstimate(
  p: ListingPrice,
  { downPaymentPercent, annualInterestPercent, loanYears } = defaultLoanTerms,
) {
  if (
    p.listingType !== 'sale' ||
    p.priceDisplayType === 'on-request' ||
    !p.price ||
    p.price <= 0 ||
    !(downPaymentPercent >= 0 && downPaymentPercent < 100) ||
    !(annualInterestPercent >= 0 && annualInterestPercent <= 100) ||
    !(loanYears > 0 && Number.isFinite(loanYears))
  ) {
    return null
  }
  const downPayment = (p.price * downPaymentPercent) / 100
  const loan = p.price - downPayment
  const rate = annualInterestPercent / 1200
  const monthly = Math.round(
    rate === 0
      ? loan / (loanYears * 12)
      : (loan * rate) / (1 - (1 + rate) ** (-loanYears * 12)),
  )
  return { monthly, loan, downPayment }
}

export function cardRate(p: ListingPrice) {
  if (p.price == null || p.priceDisplayType === 'on-request')
    return { label: 'Rates on request', monthly: null }
  if (p.listingType === 'rent')
    return { label: 'Rental rates inside', monthly: null }
  const emi = emiEstimate(p)
  if (!emi) return { label: 'Explore pricing', monthly: null }
  const compact =
    emi.monthly >= 100000
      ? rupees(emi.monthly)
      : emi.monthly >= 1000
        ? '₹' + Math.round(emi.monthly / 1000) + 'k'
        : rupees(emi.monthly)
  return { label: 'Est. EMI from ' + compact + '/mo', monthly: compact }
}

export function cardRateLabel(p: ListingPrice) {
  return cardRate(p).label
}

export function viewCountLabel(views: number) {
  return number.format(views) + (views === 1 ? ' view' : ' views')
}

export function propertyRatesPath(slug: string) {
  return '/p/' + encodeURIComponent(slug) + '#rates'
}
export function readable(value: string) {
  return value.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())
}
export function areaLabel(value: number) {
  return number.format(value) + ' sq ft'
}
export function dateLabel(value: string) {
  const date = new Date(value.slice(0, 10) + 'T12:00:00Z')
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
}
export function locationLabel(p: Pick<Property, 'locality' | 'city'>) {
  return [p.locality, p.city].filter(Boolean).join(', ')
}
export type HomeSummary = Pick<
  Property,
  | 'id'
  | 'slug'
  | 'title'
  | 'city'
  | 'locality'
  | 'landmarks'
  | 'latitude'
  | 'longitude'
  | 'listingType'
  | 'propertyType'
  | 'configuration'
  | 'bedrooms'
  | 'bathrooms'
  | 'price'
  | 'priceDisplayType'
  | 'carpetArea'
  | 'coverUrl'
  | 'availabilityStatus'
  | 'constructionStatus'
  | 'cardVersion'
  | 'cardTheme'
  | 'viewCount'
>
export function summary(p: Property): HomeSummary {
  const {
    id,
    slug,
    title,
    city,
    locality,
    landmarks,
    latitude,
    longitude,
    listingType,
    propertyType,
    configuration,
    bedrooms,
    bathrooms,
    price,
    priceDisplayType,
    carpetArea,
    coverUrl,
    availabilityStatus,
    constructionStatus,
    cardVersion,
    cardTheme,
    viewCount,
  } = p
  return {
    id,
    slug,
    title,
    city,
    locality,
    landmarks,
    latitude,
    longitude,
    listingType,
    propertyType,
    configuration,
    bedrooms,
    bathrooms,
    price,
    priceDisplayType,
    carpetArea,
    coverUrl,
    availabilityStatus,
    constructionStatus,
    cardVersion,
    cardTheme,
    viewCount,
  }
}
export const shareSizes = {
  portrait: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const
export type ShareFormat = keyof typeof shareSizes

// Invalidate both the share URL and its ETag only for the changed artwork.
export const cardDesignVersion = {
  signature: '5',
  editorial: '6',
  classic: '5',
} as const
export function cardPath(
  p: Pick<Property, 'slug' | 'cardTheme' | 'cardVersion'>,
  format = 'landscape',
  download = false,
  theme = p.cardTheme,
) {
  return (
    '/api/cards/' +
    encodeURIComponent(p.slug) +
    (download ? '/download' : '') +
    '?' +
    new URLSearchParams({
      format,
      theme,
      v: cardDesignVersion[theme] + '-' + p.cardVersion,
    }).toString()
  )
}

export function shareImagePath(
  p: Pick<Property, 'slug' | 'cardTheme' | 'cardVersion'>,
  format: ShareFormat | 'landscape' = 'landscape',
) {
  return cardPath(p, format) + '&social=1'
}

export function shareFilename(slug: string, format: ShareFormat) {
  const { width, height } = shareSizes[format]
  return `${slug}-${width}x${height}.jpg`
}
