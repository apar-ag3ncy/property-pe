'use client'

import { useEffect, useState } from 'react'
import { CalendarClock, ChevronDown, ChevronRight } from 'lucide-react'
import { followUpDays, indiaToday, rentalQueue } from '@/lib/lease'
import type { overview } from '@/lib/server/data'
import { AvailabilitySheet } from './Availability'
import { when } from './client'

type Rentals = Awaited<ReturnType<typeof overview>>['rentals']

export function RentalTracker({
  rentals,
  onChanged,
}: {
  rentals: Rentals
  onChanged: () => void
}) {
  const [selected, setSelected] = useState<Rentals[number] | null>(null)
  const [today, setToday] = useState(indiaToday)
  // A workspace can stay open across midnight or resume after days on a phone.
  useEffect(() => {
    const sync = () => setToday(indiaToday())
    const timer = window.setInterval(sync, 60_000)
    window.addEventListener('focus', sync)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', sync)
    }
  }, [])

  const queue = rentalQueue(rentals, today)
  const overdue = queue.filter(({ status }) => status === 'overdue').length
  const soon = queue.filter(({ status }) => status === 'soon').length
  const missing = queue.filter(({ status }) => status === 'missing').length
  const summary = [
    overdue && overdue + ' overdue',
    soon && soon + ' ending soon',
    missing && missing + ' undated',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <details className="bk-rentals" open={Boolean(summary)}>
        <summary>
          <span className="bk-calendar-icon">
            <CalendarClock size={21} aria-hidden />
          </span>
          <span>
            <strong>Rental follow-ups</strong>
            <small>
              {summary ||
                'No leases ending in the next ' + followUpDays + ' days'}
            </small>
          </span>
          <ChevronDown size={20} aria-hidden />
        </summary>
        <div className="bk-lease-list" data-lenis-prevent="">
          {queue.map(({ rental, status }) => {
            const end = rental.leaseEndDate
            const timing =
              end === today ? 'Ends today' : end ? when(end) : 'No end date'
            const action = {
              overdue: 'Past end date',
              soon: 'Review lease',
              missing: 'Add date',
              later: 'Edit lease',
            }[status]
            return (
              <button
                key={rental.id}
                type="button"
                aria-haspopup="dialog"
                onClick={() => setSelected(rental)}
              >
                <span>
                  <strong>{rental.title}</strong>
                  <small>{rental.referenceNumber}</small>
                </span>
                <span>
                  <strong>{timing}</strong>
                  <small>{action}</small>
                </span>
                <ChevronRight size={17} aria-hidden />
              </button>
            )
          })}
        </div>
      </details>
      {selected && (
        <AvailabilitySheet
          property={{
            ...selected,
            listingType: 'rent',
            availabilityStatus: 'rented',
          }}
          onClose={() => setSelected(null)}
          onChanged={onChanged}
        />
      )}
    </>
  )
}
