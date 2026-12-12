'use client'
import { useRef, useState } from 'react'
import { Archive, Eye, Pencil, Share2, Undo2 } from 'lucide-react'
import type { Property, Theme } from '@/lib/server/types'
import { CardSharePanel } from '@/components/ui/image-share-actions'
import { CardStylePicker } from './CardStylePicker'
import {
  Feedback,
  Sheet,
  message,
  money,
  request,
  WorkspaceLink as Link,
} from './client'

export function listingPrice(p: Property) {
  return p.priceDisplayType === 'on-request'
    ? 'Price on request'
    : (p.priceDisplayType === 'starting-from' ? 'From ' : '') +
        money(p.price) +
        (p.listingType === 'rent' && p.price != null ? ' / month' : '')
}
export function ListingActions({
  property: p,
  onClose,
  onChanged,
  start = 'actions',
}: {
  property: Property
  onClose: () => void
  onChanged: (p?: Property) => void
  start?: 'actions' | 'share'
}) {
  const [view, setView] = useState<
    'actions' | 'share' | 'archive' | 'unpublish'
  >(start)
  const [theme, setTheme] = useState(p.cardTheme)
  const [cardVersion] = useState(p.cardVersion)
  const confirmed = useRef(p.cardTheme)
  const wanted = useRef(p.cardTheme)
  const saving = useRef(false)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const live = p.publicationStatus === 'published'
  const publicPath = '/p/' + encodeURIComponent(p.slug)
  // Preview immediately. Serialize saves and skip intermediate taps when the
  // agent changes styles faster than the database can acknowledge a change.
  async function chooseTheme(next: Theme) {
    wanted.current = next
    setTheme(next)
    setError('')
    if (saving.current || next === confirmed.current) return
    saving.current = true
    setBusy(true)
    try {
      let saved: Property | undefined
      while (wanted.current !== confirmed.current) {
        const choice = wanted.current
        saved = await request<Property>('/api/properties/' + p.id, 'PATCH', {
          cardTheme: choice,
        })
        confirmed.current = choice
      }
      onChanged(saved)
    } catch (e) {
      wanted.current = confirmed.current
      setTheme(confirmed.current)
      setError('Style did not save. ' + message(e))
      onChanged()
    } finally {
      saving.current = false
      setBusy(false)
    }
  }

  async function unlist() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const path = '/api/properties/' + p.id
      const next =
        view === 'archive'
          ? await request<Property>(path, 'DELETE')
          : await request<Property>(path + '/unpublish', 'POST')
      onChanged(next)
      onClose()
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
          property={{
            slug: p.slug,
            title: p.title,
            cardVersion,
            cardTheme: theme,
          }}
          siteUrl={process.env.NEXT_PUBLIC_SITE_URL}
        >
          <CardStylePicker
            value={theme}
            onChange={chooseTheme}
            saving={busy}
            error={error}
          />
        </CardSharePanel>
      ) : view === 'archive' || view === 'unpublish' ? (
        <div className="bk-share">
          <p>
            {view === 'archive'
              ? 'This listing will move to the archive. Its public page and card will become unavailable.'
              : 'Your public page and card will become unavailable. You can edit the draft and publish it again.'}
          </p>
          <button className="bk-primary" disabled={busy} onClick={unlist}>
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
      {view !== 'share' && <Feedback error={error} />}
    </Sheet>
  )
}
