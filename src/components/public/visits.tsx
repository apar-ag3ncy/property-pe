'use client'
import Link from 'next/link'
import { ArrowRight, CalendarDays } from 'lucide-react'
import { BrandHeader, BottomTabs } from './chrome'
import { useVisits } from './local'
import { dateLabel } from '@/lib/presentation'
export function Visits() {
  const visits = useVisits()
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
              Requests made from this browser. Your broker will contact you to
              confirm the time.
            </p>
            <div className="visit-list">
              {visits.map((r) => (
                <Link
                  key={r.id}
                  className="visit-item"
                  href={'/p/' + encodeURIComponent(r.slug)}
                >
                  <CalendarDays size={22} />
                  <div>
                    <h2>{r.title}</h2>
                    <p>
                      {dateLabel(r.date)} · {r.time}
                    </p>
                  </div>
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-list">
            <CalendarDays size={30} />
            <h2>No visit requests yet</h2>
            <p>
              Open a property and choose Request a visit. A copy of your request
              will appear here.
            </p>
            <Link href="/" className="primary">
              Explore properties <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </main>
      <BottomTabs />
    </>
  )
}
