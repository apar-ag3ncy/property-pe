'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy, Download, MessageCircle, Share2 } from 'lucide-react'
import { cardShareData } from '@/lib/card-share'
import './image-share.css'

type ImageState =
  | { kind: 'loading' | 'unsupported' | 'load-error' }
  | { kind: 'ready' | 'share-error'; payload: ShareData }

// The two share controls on a listing prepare the same image. Reuse the request
// while it runs, then release it so later visits fetch the current published card.
const pendingImages = new Map<string, Promise<Blob>>()
function getCardImage(imageUrl: string) {
  const pending = pendingImages.get(imageUrl)
  if (pending) return pending
  const request = fetch(imageUrl, { signal: AbortSignal.timeout?.(15000) })
    .then(async (response) => {
      if (!response.ok) throw new Error('Image unavailable')
      const blob = await response.blob()
      if (!blob.size || blob.type !== 'image/jpeg')
        throw new Error('Invalid image')
      return blob
    })
    .finally(() => pendingImages.delete(imageUrl))
  pendingImages.set(imageUrl, request)
  return request
}

export function useCardShare(imageUrl: string, ratesUrl: string, slug: string) {
  const [prepared, setPrepared] = useState<{
    imageUrl: string
    ratesUrl: string
    state: ImageState
  }>()
  const image: ImageState =
    prepared?.imageUrl === imageUrl && prepared.ratesUrl === ratesUrl
      ? prepared.state
      : { kind: 'loading' }
  const [attempt, setAttempt] = useState(0)
  const [sending, setSending] = useState(false)
  const sendLock = useRef(false)
  const filename = slug + '-property-card.jpg'

  useEffect(() => {
    let current = true
    async function prepare(): Promise<ImageState> {
      if (
        !imageUrl ||
        typeof File !== 'function' ||
        typeof navigator.share !== 'function' ||
        typeof navigator.canShare !== 'function'
      )
        return { kind: 'unsupported' }
      const blob = await getCardImage(imageUrl)
      const file = new File([blob], filename, { type: 'image/jpeg' })
      const payload = cardShareData(file, ratesUrl, (data) =>
        navigator.canShare(data),
      )
      return payload ? { kind: 'ready', payload } : { kind: 'unsupported' }
    }
    const finish = (state: ImageState) => {
      if (current) setPrepared({ imageUrl, ratesUrl, state })
    }
    prepare().then(finish, () => finish({ kind: 'load-error' }))
    return () => {
      current = false
    }
  }, [imageUrl, ratesUrl, filename, attempt])

  async function share(fallback?: () => void) {
    if (sendLock.current) return
    if (image.kind !== 'ready' && image.kind !== 'share-error') {
      fallback?.()
      return
    }
    sendLock.current = true
    setSending(true)
    try {
      // Invoke synchronously from the tap while browser user activation is valid.
      await navigator.share(image.payload)
      setPrepared({ imageUrl, ratesUrl, state: { ...image, kind: 'ready' } })
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return
      setPrepared({
        imageUrl,
        ratesUrl,
        state: { ...image, kind: 'share-error' },
      })
      fallback?.()
    } finally {
      sendLock.current = false
      setSending(false)
    }
  }

  function retry() {
    setPrepared(undefined)
    setAttempt((n) => n + 1)
  }
  const pending = image.kind === 'loading' || sending
  const showOptions = image.kind === 'ready' || image.kind === 'share-error'
  return {
    image,
    imageUrl,
    ratesUrl,
    filename,
    pending,
    showOptions,
    sending,
    share,
    retry,
  }
}

export function ImageShareActions({
  card,
}: {
  card: ReturnType<typeof useCardShare>
}) {
  const { image, ratesUrl, imageUrl, filename, sending, share, retry } = card
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>(
    'idle',
  )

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
        ? 'Sharing didn’t open. Save the image and copy the link to send both.'
        : showNative
          ? 'If your app skips the caption, use Copy link.'
          : 'Attach the saved image and paste the rates link in your chat.'

  return (
    <div className="image-share-actions">
      {showNative ? (
        <button
          type="button"
          className="primary"
          disabled={image.kind !== 'ready' || sending}
          onClick={() => share()}
        >
          <Share2 size={18} aria-hidden />
          {image.kind === 'loading' ? 'Preparing card…' : 'Share card & link'}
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
        <button type="button" className="image-share-retry" onClick={retry}>
          Retry image
        </button>
      )}
      {image.kind === 'share-error' && (
        <button
          type="button"
          className="image-share-retry"
          disabled={sending}
          onClick={() => share()}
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
