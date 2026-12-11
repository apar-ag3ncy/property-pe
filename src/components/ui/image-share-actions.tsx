'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, MessageCircle, Share2 } from 'lucide-react'

type ImageState =
  | { kind: 'loading' | 'unsupported' | 'load-error' }
  | { kind: 'ready' | 'share-error'; file: File }

export function ImageShareActions({
  imageUrl,
  ratesUrl,
  slug,
}: {
  imageUrl: string
  ratesUrl: string
  slug: string
}) {
  const [native] = useState(
    () =>
      typeof navigator !== 'undefined' &&
      typeof File === 'function' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function',
  )
  const [image, setImage] = useState<ImageState>({
    kind: native ? 'loading' : 'unsupported',
  })
  const [attempt, setAttempt] = useState(0)
  const [sending, setSending] = useState(false)
  const sendLock = useRef(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>(
    'idle',
  )
  const filename = slug + '-property-card.jpg'

  useEffect(() => {
    if (!native) return
    const controller = new AbortController()
    async function prepare() {
      try {
        const response = await fetch(imageUrl, { signal: controller.signal })
        if (!response.ok) throw new Error('Image unavailable')
        const blob = await response.blob()
        if (!blob.size || blob.type !== 'image/jpeg')
          throw new Error('Invalid image')
        if (controller.signal.aborted) return
        const file = new File([blob], filename, { type: 'image/jpeg' })
        setImage(
          navigator.canShare({ files: [file] })
            ? { kind: 'ready', file }
            : { kind: 'unsupported' },
        )
      } catch {
        if (!controller.signal.aborted) setImage({ kind: 'load-error' })
      }
    }
    void prepare()
    return () => controller.abort()
  }, [native, imageUrl, filename, attempt])

  async function share(file: File) {
    if (sendLock.current) return
    sendLock.current = true
    setSending(true)
    try {
      await navigator.share({ files: [file] })
      setImage({ kind: 'ready', file })
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setImage({ kind: 'ready', file })
      } else {
        setImage({ kind: 'share-error', file })
      }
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

  const showNative = image.kind === 'ready' || image.kind === 'loading'
  const hint =
    image.kind === 'load-error'
      ? 'The image couldn’t be prepared. Save it or try again.'
      : image.kind === 'share-error'
        ? 'Sharing didn’t open. Save the image and attach it in WhatsApp.'
        : showNative
          ? 'Choose WhatsApp to send the image. Its QR code opens the rates.'
          : 'Attach the saved image in WhatsApp. Its QR code opens the rates.'

  return (
    <div className="image-share-actions">
      {showNative ? (
        <button
          type="button"
          className="primary"
          disabled={image.kind !== 'ready' || sending}
          onClick={() => image.kind === 'ready' && void share(image.file)}
        >
          <Share2 size={18} aria-hidden />
          {image.kind === 'loading' ? 'Preparing image…' : 'Share image'}
        </button>
      ) : (
        <a className="primary" download={filename} href={imageUrl}>
          <Download size={18} aria-hidden /> Save image
        </a>
      )}
      <p className="image-share-hint" role="status">
        {hint}
      </p>
      {image.kind === 'load-error' && (
        <button
          type="button"
          className="image-share-retry"
          onClick={() => {
            setImage({ kind: 'loading' })
            setAttempt((n) => n + 1)
          }}
        >
          Retry image
        </button>
      )}
      {image.kind === 'share-error' && (
        <button
          type="button"
          className="image-share-retry"
          disabled={sending}
          onClick={() => share(image.file)}
        >
          Try sharing again
        </button>
      )}
      <a
        className="secondary"
        href={'https://wa.me/?text=' + encodeURIComponent(ratesUrl)}
        target="_blank"
        rel="noreferrer"
      >
        <MessageCircle size={17} aria-hidden /> WhatsApp link preview
      </a>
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
        {showNative && (
          <a className="secondary" download={filename} href={imageUrl}>
            <Download size={16} aria-hidden /> Save image
          </a>
        )}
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
    </div>
  )
}
