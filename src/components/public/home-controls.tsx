'use client'

import Image from 'next/image'
import { photoProps } from './photo-sizes'
import { useState } from 'react'
import { ActionArrow } from '@/components/ui/action-arrow'
import {
  Building2,
  Check,
  ChevronDown,
  DoorOpen,
  KeyRound,
  MapPinned,
  Search,
  X,
} from 'lucide-react'
import {
  areaLabel,
  cardRateLabel,
  locationLabel,
  readable,
  rupees,
  propertyRatesPath,
  type HomeSummary,
} from '@/lib/presentation'
import {
  defaultSearch,
  findHomes,
  sortLabels,
  sortOptions,
  type HomeSearch,
} from '@/lib/home-search'
import { PropertyLink } from './property-link'

const kinds = [
  { v: 'all', title: 'All', icon: Building2 },
  { v: 'sale', title: 'Buy', icon: KeyRound },
  { v: 'rent', title: 'Rent', icon: DoorOpen },
]

export function propertyCount(n: number) {
  return n + (n === 1 ? ' property' : ' properties')
}

export function unique(values: string[]) {
  return [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'en-IN', { numeric: true }),
  )
}

export function ListingType({
  value,
  change,
}: {
  value: HomeSearch
  change: (patch: Partial<HomeSearch>) => void
}) {
  return (
    <div className="kind-switch" role="group" aria-label="Listing type">
      {kinds.map(({ v, title, icon: Icon }) => (
        <button
          type="button"
          key={v}
          aria-pressed={value.kind === v}
          onClick={() => {
            if (value.kind !== v)
              change({
                kind: v,
                max: '',
                sort: sortOptions(v).includes(value.sort)
                  ? value.sort
                  : 'featured',
              })
          }}
        >
          <Icon size={16} strokeWidth={1.8} />
          {title}
        </button>
      ))}
    </div>
  )
}

export function FilterForm({
  homes,
  initial,
  apply,
}: {
  homes: HomeSummary[]
  initial: HomeSearch
  apply: (value: HomeSearch) => void
}) {
  const [form, setForm] = useState(initial)
  const count = findHomes(homes, form).length
  const change = (patch: Partial<HomeSearch>) =>
    setForm((prev) => ({ ...prev, ...patch }))
  const reset = () => setForm(defaultSearch)
  return (
    <form
      className="public-form home-filters"
      onSubmit={(event) => {
        event.preventDefault()
        if (count) apply(form)
      }}
    >
      <div className="type-tabs">
        <ListingType value={form} change={change} />
      </div>
      {form.query.trim() && (
        <div className="applied-filters">
          <button
            type="button"
            aria-label={'Remove search for ' + form.query}
            onClick={() => change({ query: '' })}
          >
            <span>{form.query}</span> <X size={14} />
          </button>
        </div>
      )}
      {form.kind === 'all' ? (
        <p className="budget-help">Choose Buy or Rent to set a budget.</p>
      ) : (
        <label>
          {form.kind === 'sale' ? 'Maximum budget' : 'Maximum monthly rent'} (₹)
          <input
            inputMode="numeric"
            placeholder="No limit"
            value={form.max ? Number(form.max).toLocaleString('en-IN') : ''}
            onChange={(e) =>
              change({
                max: e.target.value
                  .replace(/[^0-9]/g, '')
                  .replace(/^0+/, '')
                  .slice(0, 12),
              })
            }
          />
        </label>
      )}
      {(
        [
          ['area', 'Locality', homes.map((p) => p.locality)],
          ['type', 'Property type', homes.map((p) => p.propertyType)],
          [
            'configuration',
            'Home size (BHK)',
            homes.map((p) => p.configuration),
          ],
          ['sort', 'Sort by', sortOptions(form.kind)],
        ] as const
      ).map(([key, title, options]) => (
        <label key={key}>
          {title}
          <span className="home-select">
            <select
              value={form[key]}
              onChange={(e) => change({ [key]: e.target.value })}
            >
              {key !== 'sort' && <option value="">Any</option>}
              {(key === 'sort' ? options : unique([...options, form[key]])).map(
                (v) => (
                  <option key={v} value={v}>
                    {key === 'type'
                      ? readable(v)
                      : key === 'sort'
                        ? sortLabels[v]
                        : v}
                  </option>
                ),
              )}
            </select>
            <ChevronDown size={17} aria-hidden />
          </span>
        </label>
      ))}
      <div className="filter-footer">
        {!count && (
          <p role="status">
            No matches. Try a wider search or reset the filters.
          </p>
        )}
        <div className="form-actions">
          <button className="secondary" type="button" onClick={reset}>
            Reset
          </button>
          <button className="primary" disabled={!count}>
            <span aria-live="polite">
              <span key={count}>Show {propertyCount(count)}</span>
            </span>
            <ActionArrow />
          </button>
        </div>
      </div>
    </form>
  )
}

export function ActiveFilters({
  value,
  change,
}: {
  value: HomeSearch
  change: (patch: Partial<HomeSearch>) => void
}) {
  const chips = [
    ['area', value.area],
    ['type', readable(value.type)],
    ['configuration', value.configuration],
    [
      'max',
      value.max &&
        'Up to ' +
          rupees(Number(value.max)) +
          (value.kind === 'rent' ? '/mo' : ''),
    ],
    ['sort', value.sort === 'featured' ? '' : sortLabels[value.sort]],
  ].filter(([, label]) => label)
  if (!chips.length) return null
  return (
    <div className="applied-filters">
      {chips.map(([key, label]) => (
        <button
          key={key}
          aria-label={'Remove ' + label}
          onClick={() => change({ [key]: key === 'sort' ? 'featured' : '' })}
        >
          {label}
          <X size={14} />
        </button>
      ))}
      {chips.length > 1 && (
        <button
          className="clear-all"
          onClick={() =>
            change({ ...defaultSearch, kind: value.kind, query: value.query })
          }
        >
          Clear filters
        </button>
      )}
    </div>
  )
}

export function AreaList({
  homes,
  matching,
  areas,
  current,
  apply,
}: {
  homes: HomeSummary[]
  matching: HomeSummary[]
  areas: string[]
  current: string
  apply: (area: string) => void
}) {
  const [text, setText] = useState('')
  const choices = areas.map((name) => ({
    name,
    items: homes.filter((p) => p.locality === name),
    count: matching.filter((p) => p.locality === name).length,
  }))
  const results = choices.filter(({ name, items }) =>
    [name, ...items.flatMap((p) => [p.city, p.landmarks])].some((item) =>
      item.toLowerCase().includes(text.trim().toLowerCase()),
    ),
  )
  return (
    <div className="area-chooser">
      <label className="search-field">
        <Search size={18} />
        <input
          type="search"
          aria-label="Find an area"
          placeholder="Area, station or city"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div className="area-list">
        {[{ name: '', items: homes, count: matching.length }, ...results].map(
          ({ name, items, count }) => {
            const photo = name && items.find((p) => p.coverUrl)?.coverUrl
            return (
              <button
                key={name}
                disabled={!!name && count === 0}
                onClick={() => apply(name)}
                aria-pressed={current === name}
              >
                {photo ? (
                  <Image
                    src={photo}
                    alt=""
                    width={46}
                    height={46}
                    {...photoProps(photo)}
                  />
                ) : (
                  <MapPinned size={22} />
                )}
                <span>
                  {name || 'All locations'}
                  <small>
                    {name &&
                      unique(items.map((p) => p.city)).join(', ') + ' · '}
                    {count ? propertyCount(count) : 'No matches'}
                  </small>
                </span>
                {current === name && <Check size={18} />}
              </button>
            )
          },
        )}
        {!results.length && <p role="status">No areas match your search.</p>}
      </div>
    </div>
  )
}

export function CompareHomes({ homes }: { homes: HomeSummary[] }) {
  const [pair, setPair] = useState([homes[0].id, homes[1].id])
  const selected = pair.map((id) => homes.find((p) => p.id === id))
  if (selected.some((p) => !p))
    return (
      <p role="status">
        Your shortlist changed. Close and reopen to compare the latest homes.
      </p>
    )
  const rows: [string, (p: HomeSummary) => string][] = [
    ['Location', locationLabel],
    [
      'Listing',
      (p) =>
        (p.listingType === 'sale' ? 'Buy' : 'Rent') +
        ' · ' +
        readable(p.propertyType),
    ],
    ['Layout', (p) => p.configuration],
    ['Carpet area', (p) => (p.carpetArea ? areaLabel(p.carpetArea) : '')],
    ['Construction', (p) => readable(p.constructionStatus)],
    ['Availability', (p) => readable(p.availabilityStatus)],
    ['Rates', cardRateLabel],
  ]
  const items = selected as HomeSummary[]
  return (
    <div className="compare-homes">
      <div className="compare-pair">
        {items.map((p, i) => (
          <div key={i}>
            <PropertyLink href={'/p/' + p.slug} aria-label={'View ' + p.title}>
              {p.coverUrl ? (
                <Image
                  src={p.coverUrl}
                  width={320}
                  height={190}
                  alt=""
                  {...photoProps(p.coverUrl)}
                />
              ) : (
                <Building2 size={28} />
              )}
            </PropertyLink>
            {homes.length > 2 ? (
              <span className="home-select">
                <select
                  aria-label={'Property ' + (i + 1)}
                  value={p.id}
                  onChange={(e) =>
                    setPair(
                      pair.map((id, j) => (j === i ? e.target.value : id)),
                    )
                  }
                >
                  {homes
                    .filter((h) => h.id !== pair[1 - i])
                    .map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.title}
                      </option>
                    ))}
                </select>
                <ChevronDown size={16} aria-hidden />
              </span>
            ) : (
              <strong>{p.title}</strong>
            )}
          </div>
        ))}
      </div>
      <dl>
        {rows
          .filter(([, read]) => items.some(read))
          .map(([name, read]) => (
            <div key={name}>
              <dt>{name}</dt>
              {items.map((p) => (
                <dd key={p.id}>{read(p) || 'Not listed'}</dd>
              ))}
            </div>
          ))}
      </dl>
      <div className="compare-pair">
        {items.map((p) => (
          <PropertyLink
            key={p.id}
            className="card-rates-link"
            aria-label={'Explore Rates for ' + p.title}
            href={propertyRatesPath(p.slug)}
          >
            Explore Rates <ActionArrow diagonal />
          </PropertyLink>
        ))}
      </div>
    </div>
  )
}
