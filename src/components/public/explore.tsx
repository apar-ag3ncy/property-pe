'use client'
import Link from 'next/link'
import Image, { getImageProps } from 'next/image'
import { useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Bookmark,
  Columns2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Share2,
  Eye,
  Images,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import {
  areaLabel,
  cardRateLabel,
  locationLabel,
  propertyRatesPath,
  readable,
  viewCountLabel,
  type HomeSummary,
} from '@/lib/presentation'
import { AreaMap } from './area-map'
import { BottomTabs, BrandHeader, SaveButton } from './chrome'
import { useSaved, track } from './local'
import {
  defaultSearch,
  findHomes,
  searchFromParams,
  setSearchParams,
  type HomeSearch,
} from '@/lib/home-search'
import {
  AreaList,
  ActiveFilters,
  CompareHomes,
  FilterForm,
  ListingType,
  propertyCount,
  unique,
} from './home-controls'
import { CardSharePanel } from '@/components/ui/image-share-actions'
import './browse.css'
import { PropertyLink } from './property-link'
import { useResultMotion } from './use-result-motion'
import { usePropertyCarousel } from './use-property-carousel'
const coverSizes = {
  featured: '(min-width: 1320px) 675px, (min-width: 768px) 52vw',
  result:
    '(min-width: 1320px) 290px, (min-width: 1152px) 22vw, (min-width: 900px) 30vw, (min-width: 768px) 44vw',
}
function Cover({
  p,
  priority = false,
  slot = 'result',
}: {
  p: HomeSummary
  priority?: boolean
  slot?: keyof typeof coverSizes
}) {
  if (!p.coverUrl) {
    return (
      <div className="no-cover">
        <Building2 size={32} />
      </div>
    )
  }
  const source = {
    src: p.coverUrl,
    width: 900,
    height: 670,
    unoptimized: p.coverUrl.startsWith('/api/'),
  }
  const desktop = getImageProps({
    ...source,
    alt: p.title,
    sizes: coverSizes[slot],
  }).props
  return (
    <picture className="cover-picture">
      {desktop.srcSet && (
        <source
          media="(min-width: 768px)"
          srcSet={desktop.srcSet}
          sizes={desktop.sizes}
        />
      )}
      <Image
        {...source}
        alt={p.title}
        sizes="(max-width: 480px) 86vw, 425px"
        className="property-photo"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
      />
    </picture>
  )
}
function CardRates({
  p,
  featured = false,
}: {
  p: HomeSummary
  featured?: boolean
}) {
  const specs = [p.configuration, p.carpetArea && areaLabel(p.carpetArea)]
    .filter(Boolean)
    .join(' · ')
  return (
    <div className="card-rates">
      <div className="card-rate-summary">
        <strong>{cardRateLabel(p)}</strong>
        <div className="card-rate-facts">
          {featured && specs && <span>{specs}</span>}
          <span className="card-view-count">
            <Eye size={14} aria-hidden />
            {viewCountLabel(p.viewCount)}
          </span>
        </div>
      </div>
      <PropertyLink
        className="card-rates-link"
        href={propertyRatesPath(p.slug)}
        aria-label={'Explore Rates for ' + p.title}
      >
        Explore Rates <ArrowUpRight size={16} aria-hidden />
      </PropertyLink>
    </div>
  )
}
type Share = (p: HomeSummary) => void

function QuickShare({ p, share }: { p: HomeSummary; share: Share }) {
  return (
    <button
      className="icon-button quick-share"
      aria-haspopup="dialog"
      aria-label={'Share ' + p.title}
      onClick={() => share(p)}
    >
      <Share2 size={18} />
    </button>
  )
}

function listingLabel(p: HomeSummary) {
  if (p.availabilityStatus && p.availabilityStatus !== 'available')
    return readable(p.availabilityStatus)
  return p.listingType === 'sale' ? 'For sale' : 'For rent'
}

function Discovery({
  share,
  items,
  mapOpen,
}: {
  share: Share
  items: HomeSummary[]
  mapOpen: boolean
}) {
  const {
    index: active,
    trackRef,
    select,
    onScroll,
  } = usePropertyCarousel(items.length)
  return (
    <div className="discover-layout" data-map={mapOpen}>
      <section aria-label="Featured properties" className="featured-section">
        {items.length > 1 && (
          <div className="rail-tools">
            <span aria-live="polite">
              {active + 1} / {items.length}
            </span>
            <button
              className="rail-arrow"
              aria-label="Previous featured property"
              disabled={active === 0}
              onClick={() => select(active - 1)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              className="rail-arrow"
              aria-label="Next featured property"
              disabled={active === items.length - 1}
              onClick={() => select(active + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
        <div ref={trackRef} className="feature-rail" onScroll={onScroll}>
          {items.map((p, i) => (
            <article className="feature-card" key={p.id} inert={active !== i}>
              <div className="feature-image">
                <PropertyLink
                  href={'/p/' + p.slug}
                  aria-label={'View ' + p.title}
                >
                  <Cover p={p} priority={i === 0} slot="featured" />
                  <div className="photo-scrim" />
                  <span className="sale-tag">
                    <i />
                    {listingLabel(p)}
                  </span>
                  <div className="feature-title">
                    <h3>{p.title}</h3>
                    <p>
                      <MapPin size={14} />
                      {locationLabel(p)}
                    </p>
                  </div>
                </PropertyLink>
                <SaveButton id={p.id} title={p.title} overlay />
                <QuickShare p={p} share={share} />
              </div>
              <CardRates p={p} featured />
            </article>
          ))}
        </div>
      </section>
      <AreaMap
        properties={items}
        activeId={items[active]?.id}
        onSelect={(id) => select(items.findIndex((item) => item.id === id))}
      />
    </div>
  )
}
function CompactProperty({ p, share }: { p: HomeSummary; share: Share }) {
  return (
    <article className="compact-property">
      <PropertyLink
        className="compact-overview"
        href={'/p/' + p.slug}
        aria-label={'View ' + p.title}
      >
        <div className="compact-pic">
          <Cover p={p} />
        </div>
        <div className="compact-text">
          <small>
            {listingLabel(p)} ·{' '}
            {p.configuration || readable(p.propertyType)}
          </small>
          <h3>{p.title}</h3>
          <p>{locationLabel(p)}</p>
        </div>
      </PropertyLink>
      <div className="result-actions">
        <SaveButton id={p.id} title={p.title} />
        <QuickShare p={p} share={share} />
      </div>
      <CardRates p={p} />
    </article>
  )
}
export function Explore({
  properties,
  demo = false,
  preview = false,
  savedOnly = false,
  siteUrl,
}: {
  properties: HomeSummary[]
  demo?: boolean
  preview?: boolean
  savedOnly?: boolean
  siteUrl: string
}) {
  const params = useSearchParams()
  // Feedback is immediate while the router commits a history change. A new
  // URL (including tapping Explore again) always replaces the previous edit.
  const [edit, setEdit] = useState<{
    from: typeof params
    value: HomeSearch
  }>()
  const filters = edit?.from === params ? edit.value : searchFromParams(params)
  const [mapOpen, setMapOpen] = useState(false)
  const [sheet, setSheet] = useState<'filters' | 'area' | 'compare' | null>(
    null,
  )
  const [sharing, setSharing] = useState<HomeSummary>()
  const input = useRef<HTMLInputElement>(null)
  const saved = useSaved()
  const shortlist = new Map(properties.map((home) => [home.id, home]))
  const base = savedOnly
    ? saved.flatMap((id) => shortlist.get(id) ?? [])
    : properties
  const areas = unique(base.map((p) => p.locality))
  const cities = unique(base.map((p) => p.city))
  const found = findHomes(base, filters)
  const resultsKey = found.map((p) => p.id).join(':')
  const resultsRef = useResultMotion(resultsKey)
  const advanced = !!(
    filters.area ||
    filters.configuration ||
    filters.type ||
    filters.max ||
    filters.sort !== 'featured'
  )
  const narrowed = advanced || !!filters.query.trim() || filters.kind !== 'all'
  const location = filters.area || (cities.length === 1 ? cities[0] : '')
  const heading = savedOnly
    ? 'Saved properties'
    : location
      ? 'Homes in ' + location
      : 'Explore properties'

  // Keep back navigation and shared searches useful without a server round trip.
  function change(patch: Partial<HomeSearch>) {
    const next = { ...filters, ...patch }
    setEdit({ from: params, value: next })
    const url = new URL(window.location.href)
    setSearchParams(url.searchParams, next)
    if (url.href !== window.location.href)
      window.history.replaceState(null, '', url)
  }
  function apply(patch: Partial<HomeSearch>) {
    change(patch)
    setSheet(null)
  }
  function share(p: HomeSummary) {
    setSharing(p)
    if (!preview) track(p.id, 'share')
  }
  return (
    <>
      <BrandHeader preview={preview}>
        <button
          className="location-pill"
          disabled={!areas.length}
          aria-expanded={sheet === 'area'}
          aria-haspopup="dialog"
          onClick={() => setSheet('area')}
        >
          <MapPin size={16} />
          <span>
            {filters.area ||
              (cities.length === 1 ? cities[0] : 'All locations')}
          </span>
          <ChevronDown size={14} />
        </button>
      </BrandHeader>
      <main className="browse-body">
        <div className="browse-intro">
          <div className="browse-heading">
            <h1>{heading}</h1>
            {preview && <p className="preview-caption">Sample properties</p>}
          </div>
          {(!savedOnly || base.length > 0) && (
            <>
              <div className="search-bar">
                <div className="search-field" role="search">
                  <Search size={20} />
                  <input
                    type="search"
                    aria-label="Search properties"
                    placeholder="Property, area or city"
                    ref={input}
                    maxLength={160}
                    enterKeyHint="search"
                    value={filters.query}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.currentTarget.blur()
                    }}
                    onChange={(e) => change({ query: e.target.value })}
                  />
                  {filters.query && (
                    <button
                      className="clear-search"
                      aria-label="Clear search"
                      onClick={() => {
                        change({ query: '' })
                        input.current?.focus()
                      }}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
                <button
                  className="filter-button"
                  aria-label="Filter properties"
                  aria-haspopup="dialog"
                  aria-expanded={sheet === 'filters'}
                  onClick={() => setSheet('filters')}
                >
                  <SlidersHorizontal size={21} />
                  <span className="wide-only">Filters</span>
                  {advanced && <i />}
                </button>
              </div>
              <div className="type-tabs">
                <ListingType value={filters} change={change} />
                {!savedOnly && found.length > 0 && (
                  <button
                    className="map-switch"
                    aria-pressed={mapOpen}
                    onClick={() => setMapOpen(!mapOpen)}
                  >
                    {mapOpen ? <Images size={16} /> : <MapIcon size={16} />}
                    {mapOpen ? 'Photos' : 'Map'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
        <ActiveFilters value={filters} change={change} />

        {!savedOnly && found.length > 0 && (
          <Discovery
            key={resultsKey}
            items={found}
            share={share}
            mapOpen={mapOpen}
          />
        )}
        <section
          ref={resultsRef}
          className="results-block"
          aria-label="Property results"
        >
          <div className="section-line">
            <h2>
              {savedOnly
                ? 'Your shortlist'
                : narrowed
                  ? 'Matching properties'
                  : 'All properties'}
            </h2>
            <span
              className={
                savedOnly && base.length > 1 ? 'sr-only' : 'muted-count'
              }
              aria-live="polite"
              aria-atomic="true"
            >
              {propertyCount(found.length)}
            </span>
            {savedOnly && base.length > 1 && (
              <button
                className="compare-button"
                aria-haspopup="dialog"
                onClick={() => setSheet('compare')}
              >
                <Columns2 size={17} /> Compare
              </button>
            )}
          </div>
          {found.map((p) => (
            <CompactProperty share={share} p={p} key={p.id} />
          ))}
          {!found.length && (
            <div className="empty-list">
              {savedOnly && !base.length ? (
                <Bookmark size={29} />
              ) : (
                <Search size={27} />
              )}
              <h3>
                {savedOnly && !base.length
                  ? 'Your shortlist starts here'
                  : narrowed
                    ? 'No matching properties'
                    : 'No published properties yet'}
              </h3>
              <p>
                {savedOnly && !base.length
                  ? 'Bookmark homes to compare them here on this device.'
                  : narrowed
                    ? 'Try a different locality or clear your filters.'
                    : 'Published property cards will appear here.'}
              </p>
              {narrowed && (!savedOnly || base.length > 0) ? (
                <button
                  className="primary"
                  onClick={() => change(defaultSearch)}
                >
                  Show all properties
                </button>
              ) : savedOnly ? (
                <Link className="primary" href="/">
                  Explore properties <ArrowRight size={16} />
                </Link>
              ) : !preview ? (
                <Link className="primary" href="/dashboard">
                  Open agent workspace <ArrowRight size={16} />
                </Link>
              ) : null}
            </div>
          )}
        </section>
        {demo && !preview && (
          <p className="demo-note">
            Demo collection · Illustrative listings and photography
          </p>
        )}
      </main>
      <BottomTabs preview={preview} />
      <Sheet
        open={sheet !== null}
        onOpenChange={(open) => {
          if (!open) setSheet(null)
        }}
        title={
          sheet === 'area'
            ? 'Choose an area'
            : sheet === 'compare'
              ? 'Compare homes'
              : 'Filter properties'
        }
      >
        {sheet === 'area' && (
          <AreaList
            homes={base}
            areas={areas}
            current={filters.area}
            apply={(area) => apply({ area })}
          />
        )}
        {sheet === 'filters' && (
          <FilterForm homes={base} initial={filters} apply={apply} />
        )}
        {sheet === 'compare' && base.length >= 2 && (
          <CompareHomes homes={base} />
        )}
      </Sheet>
      <Sheet
        open={!!sharing}
        onOpenChange={(open) => {
          if (!open) setSharing(undefined)
        }}
        title="Share property card"
      >
        {sharing && (
          <CardSharePanel
            property={sharing}
            siteUrl={siteUrl}
            onExplore={() => setSharing(undefined)}
          />
        )}
      </Sheet>
    </>
  )
}
