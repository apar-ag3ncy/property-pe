'use client'

import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import {
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Eye,
  Mail,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react'
import type { PortfolioStats } from '@/lib/server/overview'
import { WorkspaceLink as Link } from './client'

export type Scope = 'all' | 'sale' | 'rent'

export function listingPath(scope: Scope, status?: string) {
  const query = new URLSearchParams()
  if (scope !== 'all') query.set('listingType', scope)
  if (status)
    query.set(
      status === 'published' ? 'publicationStatus' : 'availabilityStatus',
      status,
    )
  return '/dashboard/properties' + (query.size ? '?' + query.toString() : '')
}

const format = new Intl.NumberFormat('en-IN')

function Count({ value }: { value: number }) {
  const output = useRef<HTMLSpanElement>(null)
  const current = useRef(0)
  useLayoutEffect(() => {
    const node = output.current
    if (!node) return
    const start = current.current
    node.textContent = format.format(value)
    if (start === value) return
    current.current = value
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      current.current = start
      node.textContent = format.format(start)
      const counter = { n: start }
      gsap.to(counter, {
        n: value,
        duration: 0.45,
        ease: 'power3.out',
        onUpdate: () => {
          const next = Math.round(counter.n)
          if (next !== current.current) {
            current.current = next
            node.textContent = format.format(next)
          }
        },
      })
      return () => {
        node.textContent = format.format(value)
      }
    })
    return () => media.revert()
  }, [value])
  return (
    <>
      <span className="sr-only">{format.format(value)}</span>
      <span aria-hidden ref={output}>
        {format.format(value)}
      </span>
    </>
  )
}

function Meter({ status, fraction }: { status?: string; fraction: number }) {
  if (!status) {
    return (
      <svg className="bk-towers" viewBox="0 0 78 52" aria-hidden>
        <path d="M2 51V21l20-7v37Z" fill="#797979" />
        <path d="M26 51V8L46 1v50Z" fill="#aaa" />
        <path d="M50 51V23l20-7v35Z" fill="#fff" />
        <path
          d="M8 26v21m6-23v23m18-34v34m6-36v36m18-18v18m6-20v20"
          stroke="#191919"
          strokeWidth="2"
          strokeDasharray="3 3"
        />
      </svg>
    )
  }
  if (status === 'available') {
    return (
      <svg className="bk-ring" viewBox="0 0 56 56" aria-hidden>
        <circle cx="28" cy="28" r="23" strokeOpacity=".13" />
        <circle
          cx="28"
          cy="28"
          r="23"
          transform="rotate(-90 28 28)"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 * (1 - fraction)}
        />
        <text x="28" y="33">
          {Math.round(100 * fraction)}%
        </text>
      </svg>
    )
  }
  const bars = status === 'sold' ? 14 : 6
  return (
    <span className="bk-bar-meter" aria-hidden>
      {Array.from({ length: bars }, (_, i) => (
        <i key={i}>
          <b
            style={{
              transform:
                'scaleY(' + Math.min(1, Math.max(0, fraction * bars - i)) + ')',
            }}
          />
        </i>
      ))}
    </span>
  )
}

type Props = { stats: PortfolioStats; scope: Scope }

export function Metrics({ stats, scope }: Props) {
  const rental = scope === 'rent'
  const metrics = [
    { title: 'Properties', count: stats.total },
    { title: 'Available', count: stats.available, status: 'available' },
    scope === 'all'
      ? { title: 'Rented', count: stats.rented, status: 'rented' }
      : { title: 'Reserved', count: stats.reserved, status: 'reserved' },
    {
      title: rental ? 'Rented' : 'Sold',
      count: rental ? stats.rented : stats.sold,
      status: rental ? 'rented' : 'sold',
    },
  ]
  return (
    <section className="bk-metrics" aria-label="Property totals">
      {metrics.map(({ title, count, status }) => (
        <Link
          key={title}
          className="bk-metric"
          href={listingPath(scope, status)}
        >
          <span>{title}</span>
          <div>
            <strong>
              <Count value={count} />
            </strong>
            <Meter
              status={status}
              fraction={stats.total ? count / stats.total : 0}
            />
          </div>
          <span className="bk-metric-link">
            {status ? 'View listings' : 'All listings'}{' '}
            <ArrowUpRight size={15} aria-hidden />
          </span>
        </Link>
      ))}
    </section>
  )
}

function ViewingGauge({ viewed, published }: PortfolioStats) {
  const percent = published ? Math.round((100 * viewed) / published) : 0
  return (
    <div className="bk-reach">
      <svg viewBox="0 0 244 124" aria-hidden>
        <path
          d="M5 122A117 117 0 0 1 239 122"
          stroke="#969696"
          strokeWidth="10"
          pathLength="100"
          strokeDasharray=".5 1.5"
        />
        <path
          d="M25 122A97 97 0 0 1 219 122"
          stroke="#393939"
          strokeWidth="15"
        />
        <path
          className="bk-gauge-value"
          d="M25 122A97 97 0 0 1 219 122"
          stroke="#fff"
          strokeWidth="15"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - percent}
        />
      </svg>
      <strong>
        {published ? (
          <>
            <Count value={percent} />%
          </>
        ) : (
          '—'
        )}
      </strong>
      <span>
        {format.format(viewed)} of {format.format(published)} published listings
        viewed
      </span>
    </div>
  )
}

export function BuyerActivity({ stats }: { stats: PortfolioStats }) {
  const events = new Map(stats.events.map((e) => [e.type, e.count]))
  return (
    <section className="bk-buyer-activity" aria-label="Buyer activity">
      <h2>
        Buyer activity <span className="bk-activity-range">All time</span>
      </h2>
      <ViewingGauge {...stats} />
      <dl>
        {(
          [
            ['view', 'Page views', Eye],
            ['share', 'Share clicks', Share2],
            ['whatsapp', 'WhatsApp clicks', MessageCircle],
            ['call', 'Call clicks', Phone],
          ] as const
        ).map(([key, name, Icon]) => (
          <div key={key}>
            <dt>
              <Icon size={16} aria-hidden />
              {name}
            </dt>
            <dd>
              <Count value={events.get(key) ?? 0} />
            </dd>
          </div>
        ))}
      </dl>
      <div className="bk-activity-links">
        <Link href="/dashboard/enquiries">
          <Mail size={18} aria-hidden /> Enquiries
          <strong>
            <Count value={stats.enquiries} />
          </strong>
          <ChevronRight size={16} aria-hidden />
        </Link>
        <Link href="/dashboard/site-visits">
          <CalendarDays size={18} aria-hidden /> Visit requests
          <strong>
            <Count value={stats.visits} />
          </strong>
          <ChevronRight size={16} aria-hidden />
        </Link>
      </div>
    </section>
  )
}
