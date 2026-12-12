'use client'
import { useMemo, useState } from 'react'
import Image from 'next/image'
import {
  ArrowUpRight,
  Building2,
  Ellipsis,
  Plus,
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
  useData,
  WorkspaceLink as Link,
} from './client'
import { ListingActions, listingPrice } from './ListingActions'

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
export type ListingSelection = {
  property: Property
  start: 'actions' | 'share'
}

export function ListingRow({
  p,
  onMenu,
}: {
  p: Property
  onMenu: (selection: ListingSelection) => void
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
              unoptimized
              width={80}
              height={80}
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
            {label(p.publicationStatus)} · {label(p.availabilityStatus)}
          </span>
          <strong>{p.title}</strong>
          <span>
            {[p.locality, p.city].filter(Boolean).join(', ') ||
              'Location pending'}
          </span>
          <b>{listingPrice(p)}</b>
          <span>
            {[
              p.configuration,
              p.carpetArea
                ? p.carpetArea.toLocaleString('en-IN') + ' sq ft'
                : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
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
    </article>
  )
}
export default function Listings({
  initialFilters,
}: {
  initialFilters: Partial<Record<FilterKey, string>>
}) {
  const { data, error, refresh, setData } =
    useData<Property[]>('/api/properties')
  const [search, setSearch] = useState(''),
    [selected, setSelected] = useState<ListingSelection | null>(null),
    [filterOpen, setFilterOpen] = useState(false)
  const [active, setActive] = useState(initialFilters)
  function updateFilters(next: typeof active) {
    setActive(next)
    // Once an agent changes the filters, a refresh should not reapply a
    // stale drill-down from Overview.
    if (location.search) history.replaceState(null, '', location.pathname)
  }
  const filtered = useMemo(
    () =>
      (data || []).filter(
        (p) =>
          (active.publicationStatus || p.publicationStatus !== 'archived') &&
          [p.title, p.city, p.locality, p.referenceNumber, p.configuration]
            .join(' ')
            .toLowerCase()
            .includes(search.trim().toLowerCase()) &&
          filters.every((f) => !active[f.key] || active[f.key] === p[f.key]),
      ),
    [data, active, search],
  )
  const totalFilters = Object.values(active).filter(Boolean).length
  return (
    <>
      <PageTitle title="My properties" />
      <div className="bk-list-tools">
        <label className="bk-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search listings"
            placeholder="Search listings"
          />
        </label>
        <button
          className="bk-filter"
          aria-label={
            'Filter listings' +
            (totalFilters ? ' (' + totalFilters + ' active)' : '')
          }
          onClick={() => setFilterOpen(true)}
        >
          <SlidersHorizontal size={18} />
          {totalFilters || ''}
        </button>
      </div>
      <div className="bk-section-heading">
        <span>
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
        <Link className="bk-link" href="/dashboard/properties/new">
          <Plus size={15} /> Add property
        </Link>
      </div>
      <Feedback error={error} />
      {!data && !error ? (
        <Loading />
      ) : filtered.length ? (
        <div className="bk-property-grid">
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
          {data?.length ? (
            <button
              className="bk-secondary"
              onClick={() => {
                updateFilters({})
                setSearch('')
              }}
            >
              Reset filters
            </button>
          ) : (
            <Link href="/dashboard/properties/new" className="bk-secondary">
              Add property <ArrowUpRight size={16} />
            </Link>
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
      {filterOpen && (
        <Sheet title="Listing filters" onClose={() => setFilterOpen(false)}>
          <div className="bk-form">
            {filters.map(({ key, name }) => (
              <label key={key}>
                {name}
                <select
                  value={active[key] || ''}
                  onChange={(e) =>
                    updateFilters({ ...active, [key]: e.target.value })
                  }
                >
                  <option value="">All</option>
                  {[
                    ...new Set(
                      [active[key], ...(data || []).map((p) => p[key])].filter(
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
            <button className="bk-primary" onClick={() => setFilterOpen(false)}>
              Show {filtered.length} listings
            </button>
            <button className="bk-text-link" onClick={() => updateFilters({})}>
              Clear filters
            </button>
          </div>
        </Sheet>
      )}
    </>
  )
}
