'use client'
import Image from 'next/image'
import { useState } from 'react'
import { Check, Copy, Download, MessageCircle, Share2 } from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import {
  cardPath,
  cardRateLabel,
  locationLabel,
  propertyRatesPath,
  type HomeSummary,
} from '@/lib/presentation'
import { track } from './local'
export function ShareCard({
  property: p,
  siteUrl,
  iconOnly = false,
  preview = false,
}: {
  property: HomeSummary
  siteUrl: string
  iconOnly?: boolean
  preview?: boolean
}) {
  const [open, setOpen] = useState(false),
    [copied, setCopied] = useState(false),
    [manual, setManual] = useState(false)
  const ratesPath = propertyRatesPath(p.slug)
  const url = new URL(ratesPath, siteUrl).href
  const message = [
    preview ? p.title + ' · Sample listing' : p.title,
    locationLabel(p),
    [p.configuration, cardRateLabel(p)].filter(Boolean).join(' · '),
    'Explore Rates · ' + url,
  ]
    .filter(Boolean)
    .join('\n')
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setManual(true)
    }
  }
  return (
    <>
      <button
        aria-label="Share property card"
        className={iconOnly ? 'icon-button' : 'secondary'}
        onClick={() => {
          setOpen(true)
          setCopied(false)
          setManual(false)
          if (!preview) track(p.id, 'share')
        }}
      >
        <Share2 size={19} />
        {!iconOnly && 'Share card'}
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Share property card">
        {open && (
          <a
            href={ratesPath}
            aria-label={'Explore Rates for ' + p.title}
            className="share-preview-link"
            onClick={() => setOpen(false)}
          >
            <Image
              unoptimized
              className="share-preview"
              src={cardPath(p)}
              width={1200}
              height={630}
              alt={'Marketing card for ' + p.title}
            />
          </a>
        )}
        <div className="share-actions">
          <a
            className="primary"
            href={'https://wa.me/?text=' + encodeURIComponent(message)}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle size={18} /> Share on WhatsApp
          </a>
          <button className="secondary" onClick={copy}>
            {copied ? <Check size={17} /> : <Copy size={17} />}{' '}
            {copied ? 'Link copied' : 'Copy link'}
          </button>
          <a
            download
            className="secondary"
            href={cardPath(p, 'portrait', true)}
          >
            <Download size={17} /> Save image
          </a>
        </div>
        {manual && (
          <label className="fallback-url">
            Property link
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
        )}
      </Sheet>
    </>
  )
}
