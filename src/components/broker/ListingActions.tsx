'use client'
import { useState } from 'react'
import Link from 'next/link'
import { Archive, Eye, Pencil, Share2, Undo2 } from 'lucide-react'
import type { Property, Theme } from '@/lib/server/types'
import { CardSharePanel } from '@/components/ui/image-share-actions'
import { Feedback, Sheet, message, money, request, themes } from './client'

export function listingPrice(p: Property) {
  return p.priceDisplayType === 'on-request'
    ? 'Price on request'
    : (p.priceDisplayType === 'starting-from' ? 'From ' : '') +
        money(p.price) +
        (p.listingType === 'rent' && p.price != null ? ' / month' : '')
}
export function ListingActions({
  property,
  onClose,
  onChanged,
  start = 'actions',
}: {
  property: Property
  onClose: () => void
  onChanged: (p?: Property) => void
  start?: 'actions' | 'share'
}) {
  const [p, setP] = useState(property),
    [view, setView] = useState<'actions' | 'share' | 'archive' | 'unpublish'>(
      start,
    )
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const live = p.publicationStatus === 'published'
  const publicPath = '/p/' + encodeURIComponent(p.slug)
  async function update(
    method: string,
    path: string,
    body?: unknown,
    close = true,
  ) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const next = await request<Property>(path, method, body)
      if (next?.id) setP(next)
      onChanged(next)
      if (close) onClose()
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet
      title={
        view === 'share'
          ? 'Share property'
          : view === 'archive'
            ? 'Archive listing?'
            : view === 'unpublish'
              ? 'Unpublish listing?'
              : p.title
      }
      onClose={onClose}
    >
      {view === 'share' ? (
        <CardSharePanel
          property={p}
          siteUrl={process.env.NEXT_PUBLIC_SITE_URL}
          busy={busy}
        >
          <label className="bk-field card-style-field">
            Card style
            <select
              aria-label="Card style"
              value={p.cardTheme}
              disabled={busy}
              onChange={(e) =>
                update(
                  'PATCH',
                  '/api/properties/' + p.id,
                  { cardTheme: e.target.value as Theme },
                  false,
                )
              }
            >
              {themes.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
        </CardSharePanel>
      ) : view === 'archive' || view === 'unpublish' ? (
        <div className="bk-share">
          <p>
            {view === 'archive'
              ? 'This listing will move to the archive. Its public page and card will become unavailable.'
              : 'Your public page and card will become unavailable. You can edit the draft and publish it again.'}
          </p>
          <button
            className="bk-primary"
            disabled={busy}
            onClick={() =>
              view === 'archive'
                ? update('DELETE', '/api/properties/' + p.id)
                : update('POST', '/api/properties/' + p.id + '/unpublish')
            }
          >
            {busy
              ? 'Saving…'
              : view === 'archive'
                ? 'Archive listing'
                : 'Unpublish listing'}
          </button>
          <button className="bk-secondary" onClick={() => setView('actions')}>
            Keep listing
          </button>
        </div>
      ) : (
        <div className="bk-action-list">
          <Link href={'/dashboard/properties/' + p.id + '/edit'}>
            <Pencil size={19} />
            Edit listing
          </Link>
          {live ? (
            <>
              <Link href={publicPath}>
                <Eye size={19} />
                View property page
              </Link>
              <button onClick={() => setView('share')}>
                <Share2 size={19} />
                Share property
              </button>
              <button onClick={() => setView('unpublish')}>
                <Undo2 size={19} />
                Unpublish
              </button>
            </>
          ) : (
            <Link href={'/dashboard/properties/' + p.id + '/edit?step=6'}>
              <Eye size={19} />
              Review property card
            </Link>
          )}
          {p.publicationStatus !== 'archived' && (
            <button onClick={() => setView('archive')}>
              <Archive size={19} />
              Archive listing
            </button>
          )}
        </div>
      )}
      <Feedback error={error} />
    </Sheet>
  )
}
