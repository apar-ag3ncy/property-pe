'use client'
import Link from 'next/link'
import Image from 'next/image'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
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
import { PropertyPreview } from './property-preview'
import { useScrollReveal } from '@/components/ui/use-scroll-reveal'
import { usePropertyCarousel } from './use-property-carousel'
import { CarouselPosition } from './carousel-position'
import { coverSizes, photoProps, resultSizes } from './photo-sizes'

function Cover({
  p,
  priority = false,
  featured = false,
}: {
  p: HomeSummary
  priority?: boolean
  featured?: boolean
}) {
  if (!p.coverUrl) {
    return (
      <div className="no-cover">
        <Building2 size={32} />
      </div>
    )
  }
  return (
    <Image
      src={p.coverUrl}
      width={900}
      height={670}
      {...photoProps(p.coverUrl)}
      alt={p.title}
      sizes={featured ? coverSizes : resultSizes}
      className="property-photo"
      preload={priority}
      loading={priority ? undefined : 'lazy'}
      fetchPriority={priority ? 'high' : featured ? 'low' : 'auto'}
    />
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

const FeaturedProperty = memo(function FeaturedProperty({
  p,
  active,
  share,
}: {
  p: HomeSummary
  active: boolean
  share: Share
}) {
  return (
    <>
      <div className="feature-image">
        <PropertyLink href={'/p/' + p.slug} aria-label={'View ' + p.title}>
          <Cover p={p} featured priority={active} />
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
        <div className="feature-tools">
          <SaveButton id={p.id} title={p.title} overlay />
          <QuickShare p={p} share={share} />
        </div>
      </div>
      <CardRates p={p} featured />
    </>
  )
})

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
  const viewSwitch = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // On short phones the map is taller than the photo it replaces.
    if (mapOpen && viewSwitch.current?.offsetHeight) {
      viewSwitch.current.scrollIntoView({
        block: 'nearest',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      })
    }
  }, [mapOpen])
  const selectedHome = params.get('home')
  const initial = Math.max(
    0,
    items.findIndex((p) => p.slug === selectedHome),
  )
  // Keep the snap slots and every grid result, but don't hydrate a second
  // copy of the entire catalogue. Prepare each neighbour before a swipe and
  // retain the travelled range so long map glides can cross real cards.
  const [[first, last], setRange] = useState([initial, initial])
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
  } = usePropertyCarousel(items.length, initial, (index) => {
    setRange(([low, high]) => [Math.min(low, index), Math.max(high, index)])
    setView('home', index ? items[index].slug : undefined)
  })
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
      <div className="discover-layout" data-map={mapOpen}>
        <section aria-label="Property carousel" className="featured-section">
          <div ref={trackRef} className="feature-rail" onScroll={onScroll}>
            {items.map((p, i) => (
              <article className="feature-card" key={p.id} inert={active !== i}>
                {(i === 0 || (i >= first - 1 && i <= last + 1)) && (
                  <FeaturedProperty p={p} active={i === active} share={share} />
                )}
              </article>
            ))}
          </div>
        </section>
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
            <CarouselPosition count={items.length} marker={marker} />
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
            ref={viewSwitch}
            type="button"
            className="map-switch"
            onClick={() => setView('view', mapOpen ? undefined : 'map')}
          >
            {mapOpen ? <PanelsTopLeft size={17} /> : <MapIcon size={17} />}
            {mapOpen ? 'Card view' : 'Map view'}
          </button>
        </div>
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
          {rest.map((p, i) => (
            <CompactProperty
              share={share}
              p={p}
              key={p.id}
              deferPhoto={i >= 4}
            />
          ))}
        </section>
      )}
    </>
  )
}
const CompactProperty = memo(function CompactProperty({
  p,
  share,
  deferPhoto,
}: {
  p: HomeSummary
  share: Share
  deferPhoto: boolean
}) {
  // Native lazy loading can fetch several screens of photos on mobile.
  // Keep every listing searchable, but only mount later images near the fold.
  const [nearby, setNearby] = useState(false)
  const observe = useCallback((card: HTMLElement | null) => {
    if (!card) return
    if (!('IntersectionObserver' in window)) {
      setNearby(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNearby(true)
      },
      { rootMargin: '600px 0px' },
    )
    observer.observe(card)
    return () => observer.disconnect()
  }, [])
  const defer = deferPhoto && !nearby
  const photo = <Cover p={p} />
  return (
    <article className="compact-property" ref={defer ? observe : undefined}>
      <PropertyPreview
        p={p}
        cover={defer ? <noscript>{photo}</noscript> : photo}
        actions={
          <>
            <SaveButton id={p.id} title={p.title} />
            <QuickShare p={p} share={share} />
          </>
        }
      >
        <div className="compact-text">
          <small>
            {listingLabel(p)} · {p.configuration || readable(p.propertyType)}
            {p.carpetArea ? ' · ' + areaLabel(p.carpetArea) : ''}
          </small>
          <h3>{p.title}</h3>
          <p>{locationLabel(p)}</p>
        </div>
      </PropertyPreview>
      <CardRates p={p} />
    </article>
  )
})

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
  const place = filters.area || (cities.length === 1 ? cities[0] : '')
  const noun = residential ? 'Homes' : 'Properties'
  const heading = savedOnly ? 'Saved properties' : noun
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
    // A narrower filter can leave the exact same carousel mounted.
    if (
      url.searchParams.has('home') &&
      findHomes(base, next)
        .map((p) => p.id)
        .join(':') !== resultsKey
    )
      url.searchParams.delete('home')
    if (url.href !== window.location.href)
      window.history.replaceState(null, '', url)
  }
  function apply(patch: Partial<HomeSearch>) {
    change(patch)
    setSheet(null)
  }
  const share = useCallback(
    (p: HomeSummary) => {
      setSharing(p)
      if (!preview) track(p.id, 'share')
    },
    [preview],
  )
  const areaPicker = areas.length > 0 && (
    <button
      className="location-pill"
      title="Choose an area"
      aria-expanded={sheet === 'area'}
      aria-haspopup="dialog"
      onClick={() => setSheet('area')}
    >
      <MapPin size={17} aria-hidden />
      <span>{place || 'all locations'}</span>
      <ChevronDown size={20} aria-hidden />
    </button>
  )
  const headerArea = !savedOnly && !!areaPicker
  return (
    <>
      <BrandHeader preview={preview}>
        {headerArea && areaPicker}
      </BrandHeader>
      <main className="browse-body home-browse" data-explore={!savedOnly}>
        <div className="browse-intro">
          <div className="browse-heading">
            <h1
              className={headerArea ? 'explore-title' : undefined}
              aria-label={headerArea ? (place ? heading + ' in ' + place : heading + ' across all locations') : undefined}
            >
              {heading}
              {areaPicker && (
                <>
                  {place ? ' in ' : ' across '}
                  {areaPicker}
                </>
              )}
            </h1>
            {preview && <p className="preview-caption">Sample properties</p>}
          </div>
          {base.length > 0 && (
            <div className="browse-search">
              <div className="search-bar">
                <div className="search-field" role="search">
                  <Search size={20} />
                  <input
                    type="search"
                    aria-label="Search properties"
                    placeholder="Area, station, property or BHK"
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
            </div>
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
            {found.map((p, i) => (
              <CompactProperty
                share={share}
                p={p}
                key={p.id}
                deferPhoto={i >= 4}
              />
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
