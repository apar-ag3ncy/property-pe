'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, MessageCircle, Share2 } from 'lucide-react'
import { createCardImages } from '@/lib/card-images'
import { cardShareData } from '@/lib/card-share'
import {
  propertyRatesPath,
  shareFilename,
  shareImagePath,
  shareSizes,
  type HomeSummary,
  type ShareFormat,
} from '@/lib/presentation'
import { CardPlaceholder } from './card-placeholder'
import { CardStylePicker, type StyleControl } from './card-style-picker'
import './image-share.css'

const choices = [
  { format: 'portrait', label: 'WhatsApp & DMs' },
  { format: 'story', label: 'Stories & status' },
] as const

export function CardSharePanel({
  property,
  siteUrl,
  onExplore,
  styleControl,
}: {
  property: Pick<HomeSummary, 'slug' | 'title' | 'cardTheme' | 'cardVersion'>
  siteUrl?: string
  onExplore?: () => void
  styleControl?: StyleControl
}) {
  const [format, setFormat] = useState<ShareFormat>('portrait')
  const [images] = useState(createCardImages)
  // A buyer's choice lasts only for this sheet. Only the workspace supplies
  // a controlled picker that can save a new default to the listing.
  const [localTheme, setLocalTheme] = useState(property.cardTheme)
  const card = styleControl ? property : { ...property, cardTheme: localTheme }
  const imageUrl = shareImagePath(card, format)
  const alternate = shareImagePath(
    card,
    format === 'portrait' ? 'story' : 'portrait',
  )
  useEffect(() => images.clear, [images])
  useEffect(() => {
    // Warm the other size only after the selected file has arrived. Respect
    // users on a metered connection and skip superseded style selections.
    const network = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string }
      }
    ).connection
    if (network?.saveData || network?.effectiveType?.includes('2g')) return
    let active = true
    images
      .load(imageUrl)
      .then(() => {
        if (active) return images.load(alternate, 'low')
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [images, imageUrl, alternate])
  const path = propertyRatesPath(property.slug)
  const origin =
    siteUrl || (typeof window !== 'undefined' && window.location.origin)
  const ratesUrl = origin ? new URL(path, origin).href : path

  return (
    <div className="card-share-panel" data-format={format}>
      <h3 className="share-property-name">{property.title}</h3>
      <div className="share-sizes" role="group" aria-label="Card size">
        {choices.map((choice) => {
          const { width, height } = shareSizes[choice.format]
          return (
            <button
              type="button"
              key={choice.format}
              aria-pressed={choice.format === format}
              onClick={() => setFormat(choice.format)}
            >
              <span
                aria-hidden
                className="share-aspect"
                style={{ aspectRatio: width / height }}
              >
                {choice.format === format && (
                  <Check size={11} strokeWidth={2.6} />
                )}
              </span>
              <span>
                {choice.label}
                <small>
                  {width} × {height}
                </small>
              </span>
            </button>
          )
        })}
      </div>
      <CardStylePicker
        value={card.cardTheme}
        onChange={styleControl?.onChange ?? setLocalTheme}
        saving={styleControl?.saving}
        error={styleControl?.error}
      />
      {/* A new selection must never offer the previous file, even during loading. */}
      <PreparedCard
        key={imageUrl}
        imageUrl={imageUrl}
        title={property.title}
        ratesUrl={ratesUrl}
        format={format}
        filename={shareFilename(property.slug, format)}
        onExplore={onExplore}
        images={images}
      />
    </div>
  )
}

type PreparedImage = { url: string; payload: ShareData | null }

function supportsFileShare() {
  return (
    typeof File === 'function' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  )
}

function PreparedCard({
  imageUrl,
  ratesUrl,
  format,
  title,
  filename,
  onExplore,
  images,
}: {
  imageUrl: string
  ratesUrl: string
  format: ShareFormat
  title: string
  filename: string
  onExplore?: () => void
  images: ReturnType<typeof createCardImages>
}) {
  const [image, setImage] = useState<PreparedImage>()
  const [decoded, setDecoded] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [sending, setSending] = useState(false)
  const [shareError, setShareError] = useState(false)
  const sendLock = useRef(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>(
    'idle',
  )
  useEffect(() => {
    if (copyState !== 'copied') return
    const timer = window.setTimeout(() => setCopyState('idle'), 3200)
    return () => window.clearTimeout(timer)
  }, [copyState])

  useEffect(() => {
    let current = true
    let url: string | undefined
    async function prepare() {
      const blob = await images.load(imageUrl)
      if (!current) return

      // The preview, download and native share all use the same JPEG bytes.
      url = URL.createObjectURL(blob)
      let payload: ShareData | null = null
      if (supportsFileShare()) {
        const file = new File([blob], filename, { type: blob.type })
        payload = cardShareData(file, ratesUrl, (data) =>
          navigator.canShare(data),
        )
      }
      setImage({ url, payload })
    }
    prepare().catch(() => {
      if (current) setLoadError(true)
    })
    return () => {
      current = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [images, imageUrl, filename, ratesUrl, attempt])

  async function share() {
    if (sendLock.current || !image?.payload) return
    sendLock.current = true
    setSending(true)
    try {
      // Open the app picker directly in the tap that authorized sharing.
      await navigator.share(image.payload)
      setShareError(false)
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError'))
        setShareError(true)
    } finally {
      sendLock.current = false
      setSending(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(ratesUrl)
      setCopyState('copied')
    } catch {
      setCopyState('manual')
    }
  }

  const { width, height } = shareSizes[format]
  // Reserve the right controls while loading so the tap targets stay put.
  const native = image ? !!image.payload : supportsFileShare()
  const hint = shareError
    ? 'Sharing didn’t open. Save the image and copy the link to send both.'
    : format === 'story'
      ? 'Use Copy link for your Instagram story’s link sticker.'
      : image?.payload
        ? 'If your app skips the caption, use Copy link.'
        : 'Send the saved image with the copied rates link.'

  const save = (style: 'primary' | 'secondary') => {
    const label = (
      <>
        <Download size={style === 'primary' ? 18 : 16} aria-hidden /> Save image
      </>
    )
    return image ? (
      <a className={style} download={filename} href={image.url}>
        {label}
      </a>
    ) : (
      <button type="button" className={style} disabled>
        {label}
      </button>
    )
  }

  return (
    <>
      {loadError ? (
        <div className="share-preview-link" role="status">
          Couldn’t load this image.
        </div>
      ) : (
        <a
          className="share-preview-link"
          aria-label={image && 'Explore Rates for ' + title}
          href={image && ratesUrl}
          onClick={image && onExplore}
          aria-busy={!decoded}
        >
          <span className="share-paper" style={{ aspectRatio: width / height }}>
            <CardPlaceholder ready={decoded} />
            {image && (
              <Image
                unoptimized
                loading="eager"
                className="share-preview card-reveal"
                data-ready={decoded}
                src={image.url}
                width={width}
                height={height}
                alt={'Property card for ' + title}
                onLoad={() => setDecoded(true)}
                onError={() => {
                  images.clear()
                  setImage(undefined)
                  setLoadError(true)
                }}
              />
            )}
          </span>
        </a>
      )}
      <div className="image-share-actions">
        {loadError ? (
          <button
            type="button"
            className="primary"
            onClick={() => {
              setLoadError(false)
              setAttempt((n) => n + 1)
            }}
          >
            Retry image
          </button>
        ) : native ? (
          <button
            type="button"
            className="primary"
            disabled={!image || sending}
            aria-busy={sending}
            onClick={share}
          >
            <Share2 size={18} aria-hidden />
            {sending
              ? 'Opening share options…'
              : shareError
                ? 'Try sharing again'
                : 'Share card & link'}
          </button>
        ) : (
          save('primary')
        )}
        <div className="image-share-tools">
          <button
            type="button"
            className="secondary"
            onClick={copy}
            aria-live="polite"
          >
            {copyState === 'copied' ? (
              <Check size={16} aria-hidden />
            ) : (
              <Copy size={16} aria-hidden />
            )}
            {copyState === 'copied' ? 'Link copied' : 'Copy link'}
          </button>
          {native && save('secondary')}
        </div>
        {copyState === 'manual' && (
          <label className="fallback-url">
            Copy property link
            <input
              readOnly
              value={ratesUrl}
              onFocus={(event) => event.target.select()}
            />
          </label>
        )}
        <p className="image-share-hint" role="status">
          {image ? hint : !loadError && 'Preparing card…'}
        </p>
        <a
          className="share-wa-link"
          href={'https://wa.me/?text=' + encodeURIComponent(ratesUrl)}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={16} aria-hidden /> Share link only via WhatsApp
        </a>
      </div>
    </>
  )
}
