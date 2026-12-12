'use client'
import Link from 'next/link'
import Image, { getImageProps } from 'next/image'
import { useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  BedDouble,
  Maximize2,
  Building2,
  Bookmark,
  Columns2,
  ChevronDown,
  Share2,
  Eye,
  PanelsTopLeft,
  Map as MapIcon,
  MapPin,
  Search,
  X,
} from 'lucide-react'
import { ActionArrow } from '@/components/ui/action-arrow'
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
import { useScrollReveal } from '@/components/ui/use-scroll-reveal'
import { usePropertyCarousel } from './use-property-carousel'
import { CarouselPosition } from './carousel-position'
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
  const rental =
    p.listingType === 'rent' &&
    p.priceDisplayType !== 'on-request' &&
    p.price != null
  const action = rental ? 'View rent' : 'Explore Rates'
  return (
    <div className="card-rates">
      <div className="card-rate-summary">
        <strong>{rental ? 'Monthly rent' : cardRateLabel(p)}</strong>
        {!featured && p.viewCount > 0 && (
          <span className="card-view-count">
            <Eye size={14} aria-hidden />
            {viewCountLabel(p.viewCount)}
          </span>
        )}
      </div>
      <PropertyLink
        className="card-rates-link"
        href={propertyRatesPath(p.slug)}
        aria-label={action + ' for ' + p.title}
      >
        {action} <ActionArrow diagonal />
      </PropertyLink>
    </div>
  )
}
type Share = (p: HomeSummary) => void

function BrowseArrow({ previous = false }: { previous?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <g transform={previous ? 'rotate(180 12 12)' : undefined}>
        <path d="m9 6 6 6-6 6" />
        <path className="arrow-tail" d="M4 12h15" />
      </g>
    </svg>
  )
}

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
  residential,
}: {
  share: Share
  items: HomeSummary[]
  residential: boolean
}) {
  const params = useSearchParams()
  const mapOpen = params.get('view') === 'map'
  const selectedHome = params.get('home')
  const initial = Math.max(
    0,
    items.findIndex((p) => p.slug === selectedHome),
  )
  function setView(key: 'view' | 'home', value?: string) {
    const url = new URL(window.location.href)
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
    window.history.replaceState(null, '', url)
  }
  const {
    index: active,
    trackRef,
    marker,
    select,
    onScroll,
  } = usePropertyCarousel(items.length, initial, (index) =>
    setView('home', index ? items[index].slug : undefined),
  )
  const rest = items.filter((_, index) => active !== index)
  const othersRef = useScrollReveal('.compact-pic', items[active].id)
  const noun = residential
    ? items.length === 1
      ? 'home'
      : 'homes'
    : items.length === 1
      ? 'property'
      : 'properties'
  return (
    <>
      <div className="results-toolbar">
        <div className="result-position">
          <h2 aria-live="polite" aria-atomic="true">
            {items.length > 1 && (
              <>
                <span key={active}>{active + 1}</span> of{' '}
              </>
            )}
            {items.length} {noun}
          </h2>
          {items.length > 1 && (
            <div className="rail-tools">
              <button
                className="rail-arrow"
                type="button"
                aria-label="Previous property"
                disabled={active === 0}
                onClick={() => select(active - 1)}
              >
                <BrowseArrow previous />
              </button>
              <button
                className="rail-arrow"
                type="button"
                aria-label="Next property"
                disabled={active === items.length - 1}
                onClick={() => select(active + 1)}
              >
                <BrowseArrow />
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          className="map-switch"
          onClick={() => setView('view', mapOpen ? undefined : 'map')}
        >
          {mapOpen ? <PanelsTopLeft size={17} /> : <MapIcon size={17} />}
          {mapOpen ? 'Card view' : 'Map view'}
        </button>
      </div>
      <div className="discover-layout" data-map={mapOpen}>
        <section aria-label="Property carousel" className="featured-section">
          <div ref={trackRef} className="feature-rail" onScroll={onScroll}>
            {items.map((p, i) => (
              <article className="feature-card" key={p.id} inert={active !== i}>
                <div className="feature-image">
                  <PropertyLink
                    href={'/p/' + p.slug}
                    aria-label={'View ' + p.title}
                    featured={i === active && !mapOpen}
                  >
                    <Cover p={p} priority={i === initial} slot="featured" />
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
                      <div className="home-facts">
                        {p.configuration && (
                          <span>
                            <BedDouble size={16} /> {p.configuration}
                          </span>
                        )}
                        {!!p.carpetArea && (
                          <span>
                            <Maximize2 size={14} /> {areaLabel(p.carpetArea)}
                          </span>
                        )}
                        {p.viewCount > 0 && (
                          <span>
                            <Eye size={15} /> {viewCountLabel(p.viewCount)}
                          </span>
                        )}
                      </div>
                    </div>
                  </PropertyLink>
                  <SaveButton id={p.id} title={p.title} overlay />
                  <QuickShare p={p} share={share} />
                </div>
                <CardRates p={p} featured />
              </article>
            ))}
          </div>
          <CarouselPosition count={items.length} marker={marker} />
        </section>
        <AreaMap
          properties={items}
          activeId={items[active]?.id}
          onSelect={(id) => select(items.findIndex((item) => item.id === id))}
        />
      </div>
      {rest.length > 0 && (
        <section
          className="results-block more-homes"
          ref={othersRef}
          aria-label="Other properties"
        >
          <div className="section-line">
            <h2>More {noun}</h2>
          </div>
          {rest.map((p) => (
            <CompactProperty share={share} p={p} key={p.id} />
          ))}
        </section>
      )}
    </>
  )
}
function CompactProperty({ p, share }: { p: HomeSummary; share: Share }) {
  return (
    <article className="compact-property">
      <PropertyLink
        result
        className="compact-overview"
        href={'/p/' + p.slug}
        aria-label={'View ' + p.title}
      >
        <div className="compact-pic">
          <Cover p={p} />
        </div>
        <div className="compact-text">
          <small>
            {listingLabel(p)} · {p.configuration || readable(p.propertyType)}
            {p.carpetArea ? ' · ' + areaLabel(p.carpetArea) : ''}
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
  const resultsRef = useScrollReveal('.compact-pic', resultsKey)
  const advanced = !!(
    filters.area ||
    filters.configuration ||
    filters.type ||
    filters.max ||
    filters.sort !== 'featured'
  )
  const narrowed = advanced || !!filters.query.trim() || filters.kind !== 'all'
  const residential =
    base.length > 0 &&
    base.every((home) =>
      ['apartment', 'villa', 'independent-house'].includes(home.propertyType),
    )
  const heading = savedOnly
    ? 'Saved properties'
    : residential
      ? 'Find your home'
      : 'Find a property'
  const acrossAreas =
    sheet === 'area' || (!found.length && filters.area)
      ? findHomes(base, { ...filters, area: '' })
      : []
  const otherAreas = !found.length && filters.area && acrossAreas.length > 0

  // Keep back navigation and shared searches useful without a server round trip.
  function change(patch: Partial<HomeSearch>) {
    const next = { ...filters, ...patch }
    setEdit({ from: params, value: next })
    const url = new URL(window.location.href)
    setSearchParams(url.searchParams, next)
    url.searchParams.delete('home')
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
        {areas.length > 0 && (
          <button
            className="location-pill"
            title="Choose an area"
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
        )}
      </BrandHeader>
      <main className="browse-body home-browse" data-explore={!savedOnly}>
        <div className="browse-intro">
          <div className="browse-heading">
            <h1>{heading}</h1>
            {preview && <p className="preview-caption">Sample properties</p>}
          </div>
          {base.length > 0 && (
            <>
              <div className="search-bar">
                <div className="search-field" role="search">
                  <Search size={20} />
                  <input
                    type="search"
                    aria-label="Search properties"
                    placeholder="Search by area, property or BHK"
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
              </div>
              <div className="type-tabs">
                <ListingType value={filters} change={change} />
                <button
                  className="filter-button"
                  aria-label="Filters"
                  aria-haspopup="dialog"
                  aria-expanded={sheet === 'filters'}
                  onClick={() => setSheet('filters')}
                >
                  <svg
                    className="filter-sliders"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18M3 12h18M3 18h18" />
                    <path d="M8 4v4M8 16v4" />
                    <path d="M16 10v4" />
                  </svg>
                  Filters
                  {advanced && <i aria-hidden />}
                </button>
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
            residential={residential}
          />
        )}
        {(savedOnly || !found.length) && (
          <section
            ref={resultsRef}
            className="results-block"
            aria-label="Property results"
          >
            {savedOnly && found.length > 0 && (
              <div className="section-line">
                <h2>Your shortlist</h2>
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
            )}
            {found.map((p) => (
              <CompactProperty share={share} p={p} key={p.id} />
            ))}
            {!found.length && (
              <div className="empty-list" role="status">
                {savedOnly && !base.length ? (
                  <Bookmark size={29} />
                ) : (
                  <Search size={27} />
                )}
                <h2>
                  {savedOnly && !base.length
                    ? 'Your shortlist starts here'
                    : base.length
                      ? 'No matching properties'
                      : 'No properties to browse yet'}
                </h2>
                <p>
                  {savedOnly && !base.length
                    ? 'Save homes to compare them here on this device.'
                    : !base.length
                      ? 'Check back soon for new listings.'
                      : otherAreas
                        ? propertyCount(acrossAreas.length) +
                          (acrossAreas.length === 1 ? ' matches' : ' match') +
                          ' outside ' +
                          filters.area +
                          '.'
                        : 'Try another area, change your budget or clear your search.'}
                </p>
                {narrowed && base.length > 0 ? (
                  <button
                    className="primary"
                    onClick={() =>
                      change(otherAreas ? { area: '' } : defaultSearch)
                    }
                  >
                    {otherAreas
                      ? 'Search all areas'
                      : savedOnly
                        ? 'Show saved properties'
                        : 'Show all properties'}
                  </button>
                ) : savedOnly ? (
                  <Link className="primary" href="/">
                    Explore properties <ActionArrow />
                  </Link>
                ) : null}
              </div>
            )}
          </section>
        )}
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
            matching={acrossAreas}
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
