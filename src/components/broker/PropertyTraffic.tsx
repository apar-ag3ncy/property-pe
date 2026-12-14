'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Cloud,
  RefreshCw,
} from 'lucide-react'
import type { TrafficReport } from '@/lib/server/cloudflare'
import { locationLabel } from '@/lib/presentation'
import type { Scope } from './Portfolio'
import { WorkspaceLink } from './client'
import { isFresh, readTraffic } from './read-traffic'
import './property-traffic.css'

const number = new Intl.NumberFormat('en-IN')
const time = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})

type Period = TrafficReport['period']

export function PropertyTraffic({
  scope,
  ready,
}: {
  scope: Scope
  ready: boolean
}) {
  const [period, setPeriod] = useState<Period>('24h')
  // Keep at most two reports for this mounted workspace. Changing a listing's
  // publication status remounts the component and drops both snapshots.
  const [reports, setReports] = useState<
    Partial<Record<Period, TrafficReport>>
  >({})
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const data = reports[period]
  useEffect(() => {
    if (data) return
    const controller = new AbortController()
    const { signal } = controller
    readTraffic(period, signal).then(
      (next) => {
        if (!signal.aborted)
          setReports((previous) => ({ ...previous, [period]: next }))
      },
      (err: Error) => {
        if (!signal.aborted) {
          setReports({})
          setError(err.message)
        }
      },
    )
    return () => controller.abort()
  }, [data, period, reload])

  function selectPeriod(next: Period) {
    if (next === period) return
    const cached = reports[next]
    if (cached && !isFresh(cached))
      setReports({ ...reports, [next]: undefined })
    setError('')
    setPeriod(next)
  }

  function refresh() {
    setReports({ ...reports, [period]: undefined })
    setError('')
    setReload((n) => n + 1)
  }
  if (!ready) return null
  return (
    <section className="bk-traffic" aria-label="Cloudflare Web Analytics">
      <div className="bk-traffic-head">
        <div>
          <span>
            <Cloud size={15} aria-hidden /> Cloudflare Web Analytics
          </span>
          <h2>Most viewed properties</h2>
        </div>
        <div className="bk-traffic-actions">
          <div role="group" aria-label="Analytics period">
            {(['24h', '7d'] as const).map((value) => (
              <button
                type="button"
                key={value}
                aria-pressed={value === period}
                onClick={() => selectPeriod(value)}
              >
                {value === '24h' ? 'Last 24 hours' : 'Last 7 days'}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Refresh Cloudflare views"
            onClick={refresh}
            disabled={!data && !error}
          >
            <RefreshCw size={16} aria-hidden />
          </button>
        </div>
      </div>
      {error ? (
        <div className="bk-traffic-note" role="alert">
          {error}{' '}
          <button type="button" onClick={refresh}>
            Retry
          </button>
        </div>
      ) : data ? (
        <Ranking key={scope + period} data={data} scope={scope} />
      ) : (
        <p role="status" className="bk-traffic-note">
          Loading property views…
        </p>
      )}
    </section>
  )
}

function Ranking({ data, scope }: { data: TrafficReport; scope: Scope }) {
  const [expanded, setExpanded] = useState(false)
  const rows = data.ranked.filter(
    (row) => scope === 'all' || row.listingType === scope,
  )
  const viewed = rows.filter((row) => row.views > 0)
  const views = rows.reduce((total, row) => total + row.views, 0)
  const pages = scope === 'all' ? data.publicPages : null
  const metrics = pages
    ? ([
        ['Web visits', pages.visits],
        ['Page views', pages.views],
        ['Property views', views],
      ] as const)
    : ([
        ['Published', rows.length],
        ['Viewed', viewed.length],
        ['Property views', views],
      ] as const)
  const top = viewed.slice(0, 5)
  return (
    <div className="bk-traffic-report">
      <dl aria-live="polite">
        {metrics.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{number.format(value)}</dd>
          </div>
        ))}
      </dl>
      {!viewed.length && !expanded && (
        <p className="bk-traffic-note">
          {rows.length
            ? 'No property views in this period yet.'
            : 'No published properties in this selection.'}
        </p>
      )}
      <ol>
        {(expanded ? rows : top).map((row, index) => (
          <li key={row.id}>
            <WorkspaceLink
              href={'/dashboard/properties/' + row.id + '/edit'}
              aria-label={`Manage ${row.title}, ${number.format(row.views)} views`}
            >
              <span className="bk-traffic-rank">{index + 1}</span>
              {row.coverUrl ? (
                <Image
                  width={46}
                  height={46}
                  alt=""
                  loading="lazy"
                  unoptimized={!row.coverUrl.startsWith('/homes/')}
                  src={row.coverUrl}
                />
              ) : (
                <Building2 size={32} aria-hidden />
              )}
              <div className="bk-traffic-name">
                <strong>{row.title}</strong>
                <small title={locationLabel(row)}>
                  {[
                    row.listingType === 'sale' ? 'Sale' : 'Rent',
                    row.locality || locationLabel(row),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
                <div aria-hidden className="bk-traffic-track">
                  <i
                    style={{
                      width: (100 * row.views) / (rows[0].views || 1) + '%',
                    }}
                  />
                </div>
              </div>
              <div className="bk-traffic-count">
                <strong>{number.format(row.views)}</strong>
                <small>{row.views === 1 ? 'view' : 'views'}</small>
              </div>
              <ChevronRight size={16} aria-hidden />
            </WorkspaceLink>
          </li>
        ))}
      </ol>
      <div className="bk-traffic-foot">
        <span>
          Updated {time.format(new Date(data.asOf))} IST · Bots excluded
        </span>
        {rows.length > top.length && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? 'Show less' : 'See all ' + rows.length}
            <ChevronDown size={15} aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
