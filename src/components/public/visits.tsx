'use client'

import { ActionArrow } from '@/components/ui/action-arrow'
import { useScrollReveal } from '@/components/ui/use-scroll-reveal'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Bookmark, CalendarDays, ChevronRight } from 'lucide-react'
import { BrandHeader, BottomTabs } from './chrome'
import { useVisits, type Receipt } from './local'
import { visitClock, visitTimeLabel } from './visit-time'
import { dateLabel } from '@/lib/presentation'
import { PropertyLink } from './property-link'
import './visits.css'

function VisitList({ title, items }: { title: string; items: Receipt[] }) {
  const visitsRef = useScrollReveal('.visit-icon', items.map((item) => item.id).join(':'))
  if (!items.length) return null
  return (
    <section className="visit-section" ref={visitsRef}>
      <h2>
        {title} <span>{items.length}</span>
      </h2>
      <div className="visit-list">
        {items.map((r) => (
          <PropertyLink
            key={r.id}
            className="visit-item"
            href={'/p/' + encodeURIComponent(r.slug)}
          >
            <span className="visit-icon">
              <CalendarDays size={22} />
            </span>
            <div>
              <h3>{r.title}</h3>
              <p>
                {dateLabel(r.date)} · {visitTimeLabel(r.time)}
              </p>
            </div>
            <ChevronRight size={18} />
          </PropertyLink>
        ))}
      </div>
    </section>
  )
}

function key({ date, time }: Pick<Receipt, 'date' | 'time'>) {
  return date + 'T' + time
}

export function Visits() {
  const visits = useVisits()
  const [now, setNow] = useState(visitClock)
  useEffect(() => {
    if (!visits.length) return
    const refresh = () => setNow(visitClock())
    const timer = setInterval(refresh, 60_000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [visits.length])
  const ordered = visits.sort((a, b) => key(a).localeCompare(key(b)))
  const upcoming = ordered.filter((r) => key(r) >= key(now))
  const past = ordered.filter((r) => key(r) < key(now)).reverse()
  return (
    <>
      <BrandHeader />
      <main className="browse-body visits-body">
        <div className="browse-heading">
          <h1>Visit requests.</h1>
        </div>
        {visits.length ? (
          <>
            <p className="intro-text">
              These are copies from this browser. Check with the agent to
              confirm each visit.
            </p>
            <VisitList title="Upcoming requests" items={upcoming} />
            <VisitList title="Past dates" items={past} />
            <Link href="/" className="secondary more-visits">
              Explore properties <ArrowRight size={17} />
            </Link>
          </>
        ) : (
          <div className="empty-list">
            <span className="visit-icon">
              <CalendarDays size={26} />
            </span>
            <h2>No visit requests yet</h2>
            <p>
              Choose a property and tap <b>Request a visit</b> to send the agent
              your preferred date and time.
            </p>
            <Link href="/" className="primary">
              Explore properties <ActionArrow />
            </Link>
            <Link href="/saved" className="secondary">
              <Bookmark size={16} /> Saved properties
            </Link>
          </div>
        )}
      </main>
      <BottomTabs />
    </>
  )
}
