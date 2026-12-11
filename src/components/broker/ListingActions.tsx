'use client'
import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Archive,
  Copy,
  Download,
  Eye,
  Link2,
  MessageCircle,
  Pencil,
  Share2,
  Undo2,
} from 'lucide-react'
import type { Property, Theme } from '@/lib/server/types'
import { cardRateLabel, propertyRatesPath } from '@/lib/presentation'
import {
  Feedback,
  Sheet,
  label,
  message,
  money,
  request,
  themes,
} from './client'

export function listingPrice(p: Property) {
  return p.priceDisplayType === 'on-request'
    ? 'Price on request'
    : (p.priceDisplayType === 'starting-from' ? 'From ' : '') +
        money(p.price) +
        (p.listingType === 'rent' && p.price != null ? ' / month' : '')
}
export function cardUrl(p: Property, format = 'landscape', download = false) {
  return (
    '/api/cards/' +
    encodeURIComponent(p.slug) +
    (download ? '/download' : '') +
    '?' +
    new URLSearchParams({ format, theme: p.cardTheme, v: p.cardVersion })
  )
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
    [notice, setNotice] = useState(''),
    [error, setError] = useState(''),
    [manual, setManual] = useState('')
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
    setNotice('')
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
  const ratesPath = propertyRatesPath(p.slug)
  const publicUrl = () => new URL(ratesPath, window.location.origin).href
  async function copy() {
    setError('')
    setNotice('')
    try {
      if (!navigator.clipboard) throw Error()
      await navigator.clipboard.writeText(publicUrl())
      setNotice('Property link copied.')
    } catch {
      setManual(publicUrl())
    }
  }
  function share() {
    const lines = [
      p.title,
      [p.locality, p.city].filter(Boolean).join(', '),
      [
        p.configuration,
        p.carpetArea && p.carpetArea.toLocaleString('en-IN') + ' sq ft',
      ]
        .filter(Boolean)
        .join(' · '),
      cardRateLabel(p),
      label(p.constructionStatus),
      'Explore Rates',
      publicUrl(),
    ]
    window.open(
      'https://wa.me/?text=' +
        encodeURIComponent(lines.filter(Boolean).join('\n')),
      '_blank',
      'noopener,noreferrer',
    )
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
        <div className="bk-share">
          <Image
            unoptimized
            width={1200}
            height={630}
            className="bk-card-image"
            alt={'Digital property card for ' + p.title}
            src={cardUrl(p)}
          />
          <label className="bk-field">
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
          <button className="bk-primary" onClick={share} disabled={busy}>
            <MessageCircle size={17} />
            Share on WhatsApp
          </button>
          <div className="bk-two-actions">
            <button className="bk-secondary" onClick={copy}>
              <Copy size={15} />
              Copy link
            </button>
            <a
              className="bk-secondary"
              download
              href={cardUrl(p, 'portrait', true)}
            >
              <Download size={15} />
              Download card
            </a>
          </div>
          <Link className="bk-text-link" href={ratesPath}>
            Explore Rates <Link2 size={14} />
          </Link>
          {manual && (
            <label className="bk-field">
              Copy this property link
              <input
                readOnly
                value={manual}
                autoFocus
                onFocus={(e) => e.target.select()}
              />
            </label>
          )}
        </div>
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
      <Feedback error={error} notice={notice} />
    </Sheet>
  )
}
