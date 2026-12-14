'use client'
import { memo, useMemo, useState } from 'react'
import { useScrollReveal } from '@/components/ui/use-scroll-reveal'
import Image from 'next/image'
import {
  ArrowUpDown,
  Eye,
  X,
  Building2,
  Ellipsis,
  Plus,
  Pencil,
  Search,
  Share2,
  SlidersHorizontal,
} from 'lucide-react'
import type { Property } from '@/lib/server/types'
import {
  Feedback,
  Loading,
  PageTitle,
  Sheet,
  label,
  when,
  useData,
  WorkspaceLink as Link,
} from './client'
import { ListingActions, listingPrice } from './ListingActions'
import { areaLabel, locationLabel, viewCountLabel } from '@/lib/presentation'
import './listing-tools.css'

type FilterKey =
  | 'listingType'
  | 'publicationStatus'
  | 'availabilityStatus'
  | 'propertyType'
  | 'configuration'
  | 'locality'
  | 'constructionStatus'
const filters: { key: FilterKey; name: string }[] = [
  { key: 'listingType', name: 'Listing type' },
  { key: 'publicationStatus', name: 'Publication' },
  { key: 'availabilityStatus', name: 'Availability' },
  { key: 'propertyType', name: 'Property type' },
  { key: 'configuration', name: 'Configuration' },
  { key: 'locality', name: 'Locality' },
  { key: 'constructionStatus', name: 'Construction' },
]
type Filters = Partial<Record<FilterKey, string>>
const titleOrder = new Intl.Collator('en-IN', { numeric: true })
function matches(rows: Property[], active: Filters) {
  return rows.filter(
    (p) =>
      (active.publicationStatus || p.publicationStatus !== 'archived') &&
      filters.every(({ key }) => !active[key] || active[key] === p[key]),
  )
}

export type ListingSelection = {
  property: Property
  start: 'actions' | 'share' | 'availability'
}

export const ListingRow = memo(function ListingRow({
  p,
  onMenu,
  compact = false,
}: {
  p: Property
  onMenu: (selection: ListingSelection) => void
  compact?: boolean
}) {
  return (
    <article className="bk-listing">
      <Link
        href={'/dashboard/properties/' + p.id + '/edit'}
        className="bk-listing-open"
      >
        <span className="bk-thumb">
          {p.coverUrl ? (
            <Image
              unoptimized={!p.coverUrl.startsWith('/homes/')}
              width={80}
              height={80}
              sizes={
                compact
                  ? '112px'
                  : '(max-width: 767px) 112px, (max-width: 1279px) calc(91vw / 2 - 9px), 382px'
              }
              src={p.coverUrl}
              alt=""
              loading="lazy"
            />
          ) : (
            <Building2 size={24} />
          )}
        </span>
        <span className="bk-listing-copy">
          <span className="bk-status-txt">
            {label(p.publicationStatus)} ·{' '}
            {p.listingType === 'sale' ? 'Sale' : 'Rental'}
            {p.publicationStatus === 'archived' &&
              ' · ' + label(p.availabilityStatus)}
          </span>
          <strong>{p.title}</strong>
          <span>{locationLabel(p) || 'Location pending'}</span>
          <b>{listingPrice(p)}</b>
          <span>
            {[p.configuration, p.carpetArea ? areaLabel(p.carpetArea) : '']
              .filter(Boolean)
              .join(' · ')}
          </span>
          {p.publicationStatus === 'published' && (
            <span className="bk-listing-views">
              <Eye size={14} aria-hidden /> {viewCountLabel(p.viewCount)}
            </span>
          )}
        </span>
      </Link>
      <div className="bk-listing-actions">
        {p.publicationStatus === 'published' && (
          <button
            type="button"
            className="bk-round"
            title="Share property"
            aria-label={'Share ' + p.title}
            aria-haspopup="dialog"
            onClick={() => onMenu({ property: p, start: 'share' })}
          >
            <Share2 size={17} />
          </button>
        )}
        <button
          type="button"
          aria-label={'Actions for ' + p.title}
          aria-haspopup="dialog"
          title="Listing actions"
          className="bk-round"
          onClick={() => onMenu({ property: p, start: 'actions' })}
        >
          <Ellipsis size={20} />
        </button>
      </div>
      {p.publicationStatus !== 'archived' && (
        <button
          type="button"
          className="bk-listing-status"
          aria-haspopup="dialog"
          onClick={() => onMenu({ property: p, start: 'availability' })}
        >
          <strong>{label(p.availabilityStatus)}</strong>
          <span className="sr-only"> for {p.title} </span>
          {p.availabilityStatus === 'rented'
            ? p.leaseEndDate
              ? 'Lease ends ' + when(p.leaseEndDate)
              : 'Add end date'
            : 'Update status'}
          <Pencil size={14} aria-hidden />
        </button>
      )}
    </article>
  )
})
export default function Listings({
  initialFilters,
}: {
  initialFilters: Filters
}) {
  const { data, error, refresh, setData } =
    useData<Property[]>('/api/properties')
  const [search, setSearch] = useState(''),
    [selected, setSelected] = useState<ListingSelection | null>(null),
    [pending, setPending] = useState<Filters | null>(null),
    [sort, setSort] = useState('recent')
  const [active, setActive] = useState(initialFilters)
  function updateFilters(next: typeof active) {
    setActive(next)
    // Once an agent changes the filters, a refresh should not reapply a
    // stale drill-down from Overview.
    if (location.search) history.replaceState(null, '', location.pathname)
  }
  const searched = useMemo(() => {
    if (!search.trim()) return data ?? []
    const words = search.trim().toLowerCase().split(/\s+/)
    return (data || []).filter((p) => {
      const haystack = [
        p.title,
        p.city,
        p.locality,
        p.referenceNumber,
        p.configuration,
        p.projectName,
        p.developerName,
        p.propertyType,
        p.postalCode,
      ]
        .join(' ')
        .toLowerCase()
      return words.every((word) => haystack.includes(word))
    })
  }, [data, search])
  const filtered = useMemo(() => {
    const rows = matches(searched, active)
    if (sort === 'views') rows.sort((a, b) => b.viewCount - a.viewCount)
    if (sort === 'name')
      rows.sort((a, b) => titleOrder.compare(a.title, b.title))
    return rows
  }, [searched, active, sort])
  const matchCount = pending ? matches(searched, pending).length : 0
  const gridRef = useScrollReveal<HTMLDivElement>(
    '.bk-thumb',
    filtered.map((p) => p.id).join(':'),
  )
  const totalFilters = Object.values(active).filter(Boolean).length
  return (
    <>
      <PageTitle title="My properties" />
      <div className="bk-list-tools">
        <div className="bk-search">
          <Search size={17} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search listings"
            placeholder="Search listings"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <button
          className="bk-filter"
          aria-label={
            'Filter listings' +
            (totalFilters ? ' (' + totalFilters + ' active)' : '')
          }
          aria-haspopup="dialog"
          onClick={() => setPending(active)}
        >
          <SlidersHorizontal size={18} />
          {totalFilters || ''}
        </button>
      </div>
      <div className="bk-inventory-bar">
        <div
          className="bk-publication-options"
          role="group"
          aria-label="Publication status"
        >
          {['', 'published', 'draft', 'archived'].map((status) => (
            <button
              type="button"
              key={status}
              aria-pressed={(active.publicationStatus || '') === status}
              onClick={() =>
                updateFilters({ ...active, publicationStatus: status })
              }
            >
              {status ? (status === 'draft' ? 'Drafts' : label(status)) : 'All'}
            </button>
          ))}
        </div>
        <Link className="bk-primary" href="/dashboard/properties/new">
          <Plus size={17} aria-hidden /> Add property
        </Link>
      </div>
      <div className="bk-section-heading bk-inventory-count">
        <span role="status">
          {data && (
            <>
              {filtered.length} {filtered.length === 1 ? 'listing' : 'listings'}
            </>
          )}
          {totalFilters > 0 && (
            <button
              className="bk-clear-filters"
              aria-label="Clear listing filters"
              type="button"
              onClick={() => updateFilters({})}
            >
              {Object.values(active)
                .filter(Boolean)
                .map((v) => label(v))
                .join(' · ')}{' '}
              ×
            </button>
          )}
        </span>
        <label className="bk-list-sort">
          <ArrowUpDown size={14} aria-hidden />
          <select
            aria-label="Sort listings"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="recent">Recently updated</option>
            <option value="views">Most viewed</option>
            <option value="name">Name A–Z</option>
          </select>
        </label>
      </div>
      <Feedback error={error} retry={refresh} />
      {!data && error ? null : !data ? (
        <Loading />
      ) : filtered.length ? (
        <div className="bk-property-grid" ref={gridRef}>
          {filtered.map((p) => (
            <ListingRow key={p.id} p={p} onMenu={setSelected} />
          ))}
        </div>
      ) : (
        <div className="bk-empty">
          <Building2 size={26} />
          <h2>
            {data?.length ? 'No matching listings' : 'Your first property'}
          </h2>
          <p>
            {data?.length
              ? 'Try another search or change the filters.'
              : 'Add a property to create a shareable card.'}
          </p>
          {data.length > 0 && (
            <button
              className="bk-secondary"
              onClick={() => {
                updateFilters({})
                setSearch('')
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      )}
      {selected && (
        <ListingActions
          {...selected}
          onClose={() => setSelected(null)}
          onChanged={(next) => {
            if (!next?.id) return refresh()
            // The API returns the saved property, including its new sort key.
            setData(
              (rows) =>
                rows && [next, ...rows.filter((row) => row.id !== next.id)],
            )
          }}
        />
      )}
      {pending && (
        <Sheet title="Listing filters" onClose={() => setPending(null)}>
          <div className="bk-form bk-list-filter-form">
            {filters.map(({ key, name }) => (
              <label key={key}>
                {name}
                <select
                  value={pending[key] || ''}
                  onChange={(e) =>
                    setPending({ ...pending, [key]: e.target.value })
                  }
                >
                  <option value="">
                    {key === 'publicationStatus'
                      ? 'All except archived'
                      : 'All'}
                  </option>
                  {[
                    ...new Set(
                      [pending[key], ...(data || []).map((p) => p[key])].filter(
                        Boolean,
                      ),
                    ),
                  ]
                    .sort()
                    .map((val) => (
                      <option key={val} value={val}>
                        {label(val)}
                      </option>
                    ))}
                </select>
              </label>
            ))}
            <div className="bk-filter-buttons">
              <button className="bk-text-link" onClick={() => setPending({})}>
                Clear filters
              </button>
              <button
                className="bk-primary"
                onClick={() => {
                  updateFilters(pending)
                  setPending(null)
                }}
              >
                Show {matchCount} {matchCount === 1 ? 'listing' : 'listings'}
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </>
  )
}
