'use client'

import { useState, type FormEvent } from 'react'
import { LockKeyhole } from 'lucide-react'
import type { Property } from '@/lib/server/types'
import { followUpDays } from '@/lib/lease'
import { Feedback, Sheet, label, message, request } from './client'
import '@/components/ui/card-style-picker.css'
import './availability.css'

type Listing = Pick<
  Property,
  | 'id'
  | 'title'
  | 'referenceNumber'
  | 'listingType'
  | 'publicationStatus'
  | 'availabilityStatus'
  | 'leaseEndDate'
>

export function AvailabilityFields({
  listingType,
  status,
  endDate,
  onStatus,
  onDate,
}: {
  listingType: Property['listingType']
  status: string
  endDate: string | null
  onStatus: (value: string) => void
  onDate: (value: string | null) => void
}) {
  const options = [
    'available',
    'reserved',
    listingType === 'rent' ? 'rented' : 'sold',
  ]
  return (
    <>
      <fieldset className="bk-availability-fields">
        <legend>Availability</legend>
        <div className="bk-scope">
          {options.map((option) => (
            <button
              type="button"
              key={option}
              aria-pressed={status === option}
              onClick={() => onStatus(option)}
            >
              {label(option)}
            </button>
          ))}
        </div>
      </fieldset>
      {status === 'rented' && listingType === 'rent' && (
        <div className="bk-lease-field">
          <label>
            Lease end date (optional)
            <input
              type="date"
              value={endDate || ''}
              max="9999-12-31"
              onChange={(e) => onDate(e.target.value || null)}
            />
          </label>
          <p className="bk-hint">
            <LockKeyhole size={14} aria-hidden />
            Only your agency sees this date. Follow-ups appear on Overview from{' '}
            {followUpDays} days before the lease ends.
          </p>
        </div>
      )}
    </>
  )
}

export function AvailabilitySheet({
  property,
  onClose,
  onChanged,
}: {
  property: Listing
  onClose: () => void
  onChanged: (saved: Property) => void
}) {
  const [status, setStatus] = useState(property.availabilityStatus)
  const [endDate, setEndDate] = useState(property.leaseEndDate ?? null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const statusChanged = status !== property.availabilityStatus
  const dateChanged =
    status === 'rented' && endDate !== (property.leaseEndDate ?? null)
  const changed = statusChanged || dateChanged
  const published = property.publicationStatus === 'published'
  const editingLease = status === 'rented' && !statusChanged
  let action = 'Save changes'
  if (statusChanged) action = 'Mark as ' + status
  else if (editingLease) {
    action = dateChanged && !endDate ? 'Remove end date' : 'Save end date'
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (busy || !changed) return
    setBusy(true)
    setError('')
    try {
      const saved = await request<Property>(
        '/api/properties/' + property.id,
        'PATCH',
        {
          ...(statusChanged && { availabilityStatus: status }),
          ...(dateChanged && { leaseEndDate: endDate }),
        },
      )
      onChanged(saved)
      onClose()
    } catch (err) {
      setError(message(err))
      setBusy(false)
    }
  }

  return (
    <Sheet title="Update status" onClose={onClose} busy={busy}>
      <form className="bk-form" onSubmit={save}>
        <div className="bk-status-summary">
          <strong>{property.title}</strong>
          <span>
            {property.referenceNumber} · {label(property.publicationStatus)} ·{' '}
            {label(property.availabilityStatus)}
          </span>
        </div>
        <fieldset className="bk-fields" disabled={busy}>
          {editingLease && (
            <p className="bk-hint">
              If the lease was renewed, enter the new end date. If the home is
              vacant, select Available.
            </p>
          )}
          <AvailabilityFields
            listingType={property.listingType}
            status={status}
            endDate={endDate}
            onStatus={setStatus}
            onDate={setEndDate}
          />
          {statusChanged && (
            <p className="bk-hint">
              {published
                ? 'The public listing will show “' + label(status) + '”.'
                : 'This listing will stay unpublished.'}
              {property.leaseEndDate &&
                ' This clears the previous lease end date.'}
            </p>
          )}
          {status === 'sold' && (
            <p className="bk-hint">
              Sold homes stay in your records with no follow-ups.
            </p>
          )}
          <Feedback error={error} />
          <button className="bk-primary" type="submit" disabled={!changed}>
            {busy ? 'Saving…' : action}
          </button>
        </fieldset>
      </form>
    </Sheet>
  )
}
