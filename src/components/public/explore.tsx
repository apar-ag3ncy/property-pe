'use client'
import Link from 'next/link'
import Image, { getImageProps } from 'next/image'
import { useId, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  DoorOpen,
  Eye,
  KeyRound,
  MapPin,
  MapPinned,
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
import { BottomTabs, BrandHeader, SaveButton } from './chrome'
import { useSaved } from './local'
import { usePropertyCarousel } from './use-property-carousel'
type Filters = {
  area: string
  configuration: string
  type: string
  sort: string
}
const defaults: Filters = {
  area: '',
  configuration: '',
  type: '',
  sort: 'featured',
}
const kinds = [
  { v: 'all', title: 'All properties', icon: Building2 },
  { v: 'sale', title: 'Buy', icon: KeyRound },
  { v: 'rent', title: 'Rent', icon: DoorOpen },
]
function options(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort()
}
const coverSizes = {
  featured:
    '(min-width: 1320px) 812px, (min-width: 1024px) 62vw, (min-width: 768px) 92vw',
  area: '(min-width: 1024px) 90px, (min-width: 768px) 22vw',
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
      <Link
        className="card-rates-link"
        href={propertyRatesPath(p.slug)}
        aria-label={'Explore Rates for ' + p.title}
      >
        Explore Rates <ArrowUpRight size={16} aria-hidden />
      </Link>
    </div>
  )
}
function Featured({ items }: { items: HomeSummary[] }) {
  const {
    index: active,
    trackRef,
    move,
    onScroll,
  } = usePropertyCarousel(items.length)
  function select(i: number) {
    move(
      i,
      matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    )
  }
  return (
    <section aria-label="Featured properties" className="featured-section">
      <div className="section-line">
        <h2>Featured properties</h2>
        <div className="rail-tools">
          <span>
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
      </div>
      <div ref={trackRef} className="feature-rail" onScroll={onScroll}>
        {items.map((p, i) => (
          <article className="feature-card" key={p.id}>
            <div className="feature-image">
              <Link href={'/p/' + p.slug} aria-label={'View ' + p.title}>
                <Cover p={p} priority={i === 0} slot="featured" />
                <div className="photo-scrim" />
                <span className="sale-tag">
                  <i />
                  {p.listingType === 'sale' ? 'For sale' : 'For rent'}
                </span>
                <div className="feature-title">
                  <h3>{p.title}</h3>
                  <p>
                    <MapPin size={14} />
                    {locationLabel(p)}
                  </p>
                </div>
              </Link>
              <SaveButton id={p.id} title={p.title} overlay />
            </div>
            <CardRates p={p} featured />
          </article>
        ))}
      </div>
    </section>
  )
}
export function CompactProperty({ p }: { p: HomeSummary }) {
  return (
    <article className="compact-property">
      <Link
        className="compact-overview"
        href={'/p/' + p.slug}
        aria-label={'View ' + p.title}
      >
        <div className="compact-pic">
          <Cover p={p} />
        </div>
        <div className="compact-text">
          <small>
            {p.listingType === 'sale' ? 'For sale' : 'For rent'} ·{' '}
            {p.configuration || readable(p.propertyType)}
          </small>
          <h3>{p.title}</h3>
          <p>{locationLabel(p)}</p>
        </div>
      </Link>
      <SaveButton id={p.id} title={p.title} />
      <CardRates p={p} />
    </article>
  )
}
export function Explore({
  properties,
  demo = false,
  preview = false,
  savedOnly = false,
}: {
  properties: HomeSummary[]
  demo?: boolean
  preview?: boolean
  savedOnly?: boolean
}) {
  const [kind, setKind] = useState('all'),
    [query, setQuery] = useState(''),
    [filters, setFilters] = useState<Filters>(defaults),
    [editing, setEditing] = useState<Filters>(defaults)
  const [sheet, setSheet] = useState<'filters' | 'area' | null>(null)
  const saved = useSaved(),
    id = useId()
  const base = savedOnly
    ? properties.filter((p) => saved.includes(p.id))
    : properties
  const homesByArea = new Map<string, HomeSummary[]>()
  for (const property of base) {
    if (!property.locality) continue
    const group = homesByArea.get(property.locality)
    if (group) group.push(property)
    else homesByArea.set(property.locality, [property])
  }
  const areas = [...homesByArea.keys()].sort()
  const cities = options(base.map((p) => p.city))
  const found = base.filter(
    (p) =>
      (kind === 'all' || kind === p.listingType) &&
      (!filters.area || filters.area === p.locality) &&
      (!filters.type || filters.type === p.propertyType) &&
      (!filters.configuration || filters.configuration === p.configuration) &&
      (!query.trim() ||
        [p.title, p.city, p.locality, p.propertyType, p.configuration]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  )
  if (filters.sort !== 'featured')
    found.sort((a, b) => {
      if (a.price == null) return 1
      if (b.price == null) return -1
      return (filters.sort === 'low' ? 1 : -1) * (a.price - b.price)
    })
  const narrowed = !!(
    query.trim() ||
    filters.area ||
    filters.configuration ||
    filters.type ||
    filters.sort !== 'featured' ||
    kind !== 'all'
  )
  const defaultView = !savedOnly && !narrowed && base.length > 0
  const reset = () => {
    setFilters(defaults)
    setQuery('')
    setKind('all')
  }
  const applyArea = (area: string) => {
    setFilters((f) => ({ ...f, area }))
    setSheet(null)
  }
  return (
    <>
      <BrandHeader preview={preview}>
        <button
          className="location-pill"
          disabled={!areas.length}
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
            <h1>{savedOnly ? 'Saved properties' : 'Find your space.'}</h1>
            {preview && (
              <p className="preview-caption">
                Preview collection · Sample properties
              </p>
            )}
          </div>
          {(!savedOnly || base.length > 0) && (
            <>
              <div className="search-bar">
                <label className="search-field">
                  <Search size={20} />
                  <input
                    type="search"
                    aria-label="Search properties"
                    placeholder="Search property or locality"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <button
                  className="filter-button"
                  aria-label="Filter properties"
                  onClick={() => {
                    setEditing(filters)
                    setSheet('filters')
                  }}
                >
                  <SlidersHorizontal size={21} />
                  <span className="wide-only">Filters</span>
                  {(filters.type ||
                    filters.configuration ||
                    filters.sort !== 'featured') && <i />}
                </button>
              </div>
              <div className="type-tabs" aria-label="Listing type">
                {kinds.map(({ v, title, icon: Icon }) => (
                  <button
                    key={v}
                    aria-pressed={kind === v}
                    onClick={() => setKind(v)}
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    {title}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {defaultView && (
          <div className="discover-layout">
            <Featured items={base.slice(0, 6)} />
            {areas.length > 0 && (
              <section className="areas-section">
                <div className="section-line">
                  <h2>Browse by area</h2>
                  <button
                    className="text-action"
                    onClick={() => setSheet('area')}
                  >
                    View all <ChevronRight size={15} />
                  </button>
                </div>
                <div className="area-rail">
                  {areas.map((a) => {
                    const localHomes = homesByArea.get(a)!
                    return (
                      <button
                        className="area-card"
                        key={a}
                        onClick={() => applyArea(a)}
                      >
                        <div>
                          <Cover p={localHomes[0]} slot="area" />
                        </div>
                        <span className="area-copy">
                          <strong>{a}</strong>
                          <small className="wide-only">
                            {localHomes.length}{' '}
                            {localHomes.length === 1
                              ? 'property'
                              : 'properties'}
                          </small>
                        </span>
                        <ArrowUpRight
                          className="area-arrow wide-only"
                          size={17}
                        />
                      </button>
                    )
                  })}
                </div>
              </section>
            )}
          </div>
        )}
        <section className="results-block" aria-label="Property results">
          <div className="section-line">
            <h2>
              {savedOnly
                ? 'Your shortlist'
                : narrowed
                  ? 'Results'
                  : 'All properties'}
            </h2>
            <span className="muted-count">
              {found.length} {found.length === 1 ? 'property' : 'properties'}
            </span>
          </div>
          {narrowed && (
            <div className="applied-filters">
              {[
                filters.area,
                filters.type && readable(filters.type),
                filters.configuration,
              ]
                .filter(Boolean)
                .map((v) => (
                  <span key={v}>{v}</span>
                ))}
              <button onClick={reset}>
                Clear filters <X size={12} />
              </button>
            </div>
          )}
          {found.map((p) => (
            <CompactProperty p={p} key={p.id} />
          ))}
          {!found.length && (
            <div className="empty-list">
              <Search size={27} />
              <h3>
                {savedOnly && !base.length
                  ? 'Your shortlist starts here'
                  : narrowed
                    ? 'No matching properties'
                    : 'No published properties yet'}
              </h3>
              <p>
                {savedOnly && !base.length
                  ? 'Tap the bookmark on a property to keep its card here.'
                  : narrowed
                    ? 'Try a different locality or clear your filters.'
                    : 'Published property cards will appear here.'}
              </p>
              {narrowed ? (
                <button className="primary" onClick={reset}>
                  Clear filters
                </button>
              ) : savedOnly ? (
                <Link className="primary" href="/">
                  Explore properties <ArrowRight size={16} />
                </Link>
              ) : !preview ? (
                <Link className="primary" href="/dashboard">
                  Open broker workspace <ArrowRight size={16} />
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
        open={sheet === 'area'}
        onOpenChange={(open) => {
          if (!open) setSheet(null)
        }}
        title="Choose an area"
      >
        <div className="area-list">
          {['', ...areas].map((a) => (
            <button key={a} onClick={() => applyArea(a)}>
              <MapPinned size={19} />
              <span>
                {a || 'All locations'}
                <small>
                  {a
                    ? options(homesByArea.get(a)!.map((p) => p.city)).join(', ')
                    : 'Entire collection'}
                </small>
              </span>
              {filters.area === a && <Check size={18} />}
            </button>
          ))}
        </div>
      </Sheet>
      <Sheet
        open={sheet === 'filters'}
        onOpenChange={(open) => {
          if (!open) setSheet(null)
        }}
        title="Filter properties"
      >
        <form
          className="public-form"
          onSubmit={(e) => {
            e.preventDefault()
            setFilters(editing)
            setSheet(null)
          }}
        >
          {(
            [
              { key: 'area', label: 'Locality', list: areas },
              {
                key: 'type',
                label: 'Property type',
                list: options(base.map((p) => p.propertyType)),
              },
              {
                key: 'configuration',
                label: 'Configuration',
                list: options(base.map((p) => p.configuration)),
              },
            ] as const
          ).map((field) => (
            <label key={field.key} htmlFor={id + field.key}>
              {field.label}
              <select
                id={id + field.key}
                value={editing[field.key]}
                onChange={(e) =>
                  setEditing({ ...editing, [field.key]: e.target.value })
                }
              >
                <option value="">Any</option>
                {field.list.map((v) => (
                  <option key={v} value={v}>
                    {field.key === 'type' ? readable(v) : v}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Sort by
            <select
              value={editing.sort}
              onChange={(e) => setEditing({ ...editing, sort: e.target.value })}
            >
              <option value="featured">Featured order</option>
              <option value="low">Price · low to high</option>
              <option value="high">Price · high to low</option>
            </select>
          </label>
          <div className="form-actions">
            <button
              className="secondary"
              type="button"
              onClick={() => setEditing(defaults)}
            >
              Reset
            </button>
            <button className="primary">
              Show properties <ArrowRight size={16} />
            </button>
          </div>
        </form>
      </Sheet>
    </>
  )
}
