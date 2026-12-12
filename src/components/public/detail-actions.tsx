'use client'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Mail,
  MessageCircle,
  Phone,
} from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import { type HomeSummary } from '@/lib/presentation'
import { rememberVisit, track } from './local'
import { usePropertyCarousel } from './use-property-carousel'
export function ViewEvent({ id }: { id: string }) {
  const last = useRef('')
  useEffect(() => {
    if (last.current !== id) {
      last.current = id
      track(id, 'view')
    }
  }, [id])
  return null
}
export function Gallery({
  images,
  title,
}: {
  images: string[]
  title: string
}) {
  const [zoom, setZoom] = useState(false)
  const { index, trackRef, move, select, onScroll } = usePropertyCarousel(
    images.length,
  )
  if (!images.length) return null
  return (
    <div className="detail-media">
      <div className="detail-gallery">
        <div className="gallery-track" ref={trackRef} onScroll={onScroll}>
          {images.map((src, i) => (
            <button
              onClick={() => {
                move(i)
                setZoom(true)
              }}
              key={src}
              aria-label={'Enlarge photograph ' + (i + 1)}
            >
              <Image
                width={1000}
                height={800}
                sizes="(max-width: 480px) 92vw, (max-width: 767px) 440px, (max-width: 1023px) calc(100vw / 2), (max-width: 1319px) calc(100vw / 1.84), 720px"
                unoptimized={src.startsWith('/api/')}
                className="property-photo"
                src={src}
                alt={title + ' · photograph ' + (i + 1)}
                fetchPriority={i === 0 ? 'high' : 'auto'}
                loading={i === 0 ? 'eager' : 'lazy'}
              />
            </button>
          ))}
        </div>
        <div className="gallery-controls">
          <button
            aria-label="Enlarge property photograph"
            className="gallery-expand"
            onClick={() => setZoom(true)}
          >
            <Expand size={15} />
          </button>
          <div>
            {images.length > 1 && (
              <button
                disabled={index === 0}
                onClick={() => select(index - 1)}
                aria-label="Previous photograph"
              >
                <ChevronLeft size={16} />
              </button>
            )}
            <span aria-live="polite">
              {index + 1} / {images.length}
            </span>
            {images.length > 1 && (
              <button
                disabled={index === images.length - 1}
                onClick={() => select(index + 1)}
                aria-label="Next photograph"
              >
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
      {images.length > 1 && (
        <div
          className="detail-thumbnails"
          role="group"
          aria-label="Choose a property photograph"
        >
          {images.map((src, i) => (
            <button
              type="button"
              key={src}
              aria-label={'Show photograph ' + (i + 1)}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              <Image
                src={src}
                width={90}
                height={63}
                sizes="90px"
                unoptimized={src.startsWith('/api/')}
                alt=""
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
      <Sheet open={zoom} onOpenChange={setZoom} title="Property photos">
        <EnlargedPhotos
          images={images}
          title={title}
          initialIndex={index}
          onChange={move}
        />
      </Sheet>
    </div>
  )
}

function EnlargedPhotos({
  images,
  title,
  initialIndex,
  onChange,
}: {
  images: string[]
  title: string
  initialIndex: number
  onChange: (index: number) => void
}) {
  const { index, trackRef, select, onScroll } = usePropertyCarousel(
    images.length,
    initialIndex,
    onChange,
  )
  return (
    <>
      <div className="lightbox-track" ref={trackRef} onScroll={onScroll}>
        {images.map((src, i) => (
          <Image
            key={src}
            width={1100}
            height={880}
            sizes="(max-width: 480px) 100vw, (max-width: 767px) 440px, (max-width: 1000px) 90vw, 920px"
            unoptimized={src.startsWith('/api/')}
            className="photo-lightbox"
            src={src}
            alt={title + ' · photograph ' + (i + 1)}
            aria-hidden={i !== index}
            loading={i === index ? 'eager' : 'lazy'}
          />
        ))}
      </div>
      {images.length > 1 && (
        <div className="lightbox-nav">
          <button
            className="icon-button"
            disabled={index === 0}
            onClick={() => select(index - 1)}
            aria-label="Previous enlarged photo"
          >
            <ArrowLeft size={18} />
          </button>
          <span aria-live="polite">
            {index + 1} of {images.length}
          </span>
          <button
            className="icon-button"
            disabled={index === images.length - 1}
            onClick={() => select(index + 1)}
            aria-label="Next enlarged photo"
          >
            <ArrowRight size={18} />
          </button>
        </div>
      )}
    </>
  )
}
function localDay() {
  const d = new Date()
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function ContactActions({
  property: p,
  phone,
  whatsapp,
  siteUrl,
}: {
  property: HomeSummary
  phone: string
  whatsapp: string
  siteUrl: string
}) {
  const [mode, setMode] = useState<'enquiry' | 'visit' | null>(null),
    [done, setDone] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const confirmation = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const mark = confirmation.current
    if (
      !done ||
      !mark ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    let active = true
    let tween: { kill: () => void } | undefined
    void import('gsap').then(({ gsap }) => {
      if (active)
        tween = gsap.fromTo(
          mark,
          { scale: 0.86 },
          {
            scale: 1,
            duration: 0.25,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        )
    })
    return () => {
      active = false
      tween?.kill()
    }
  }, [done])
  const visit = mode === 'visit'
  const start = (v: 'visit' | 'enquiry') => {
    setDone(false)
    setError('')
    setMode(v)
  }
  function close() {
    if (!busy) setMode(null)
  }
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError('')
    try {
      const res = await fetch(visit ? '/api/site-visits' : '/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, propertyId: p.id }),
      })
      const obj = await res.json()
      if (!res.ok)
        throw Error(
          typeof obj.error === 'string'
            ? obj.error
            : 'Please check your details and try again.',
        )
      if (visit)
        rememberVisit({
          id: obj.data?.id || crypto.randomUUID(),
          slug: p.slug,
          title: p.title,
          date: String(form.preferredDate),
          time: String(form.preferredTime),
        })
      setDone(true)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to submit. Please try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  const contact = Boolean(phone || whatsapp)
  return (
    <>
      <div className={contact ? 'inline-request' : 'contact-bar'}>
        <button className="secondary" onClick={() => start('enquiry')}>
          <Mail size={17} /> Enquire
        </button>
        <button className="primary" onClick={() => start('visit')}>
          <CalendarDays size={17} /> Request a visit
        </button>
      </div>
      {contact && (
        <div className="contact-bar">
          {phone && (
            <a
              className={whatsapp ? 'secondary' : 'primary'}
              href={'tel:' + phone.replace(/[^+\d]/g, '')}
              onClick={() => track(p.id, 'call')}
            >
              <Phone size={17} />
              Call agent
            </a>
          )}
          {whatsapp && (
            <a
              className="primary"
              onClick={() => track(p.id, 'whatsapp')}
              href={
                'https://wa.me/' +
                whatsapp.replace(/\D/g, '') +
                '?text=' +
                encodeURIComponent(
                  'Hello, I’m interested in ' +
                    p.title +
                    '. ' +
                    siteUrl +
                    '/p/' +
                    p.slug,
                )
              }
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={17} />
              WhatsApp
            </a>
          )}
        </div>
      )}
      <Sheet
        open={mode !== null}
        onOpenChange={(v) => {
          if (!v) close()
        }}
        title={
          done
            ? visit
              ? 'Visit requested'
              : 'Enquiry sent'
            : visit
              ? 'Request a visit'
              : 'Enquire about this property'
        }
      >
        {done ? (
          <div className="success-body">
            <span ref={confirmation} className="done-mark">
              <Check />
            </span>
            <p>
              {visit
                ? 'Your agent will contact you to confirm the date and time for '
                : 'Your enquiry has been sent to the agent for '}
              {p.title}.
            </p>
            <button className="primary" onClick={close}>
              Done
            </button>
          </div>
        ) : (
          <form className="public-form" onSubmit={send}>
            <p className="form-property">
              {p.title} · {p.locality || p.city}
            </p>
            <label>
              Your name
              <input
                required
                minLength={2}
                maxLength={100}
                name="customerName"
                autoComplete="name"
                placeholder="Full name"
              />
            </label>
            <label>
              Phone number
              <input
                required
                type="tel"
                inputMode="tel"
                name="customerPhone"
                maxLength={24}
                autoComplete="tel"
                placeholder="+91"
              />
            </label>
            {visit ? (
              <div className="form-split">
                <label>
                  Preferred date
                  <input
                    required
                    type="date"
                    name="preferredDate"
                    min={localDay()}
                  />
                </label>
                <label>
                  Preferred time
                  <input required type="time" name="preferredTime" />
                </label>
              </div>
            ) : (
              <label>
                Email <small>(optional)</small>
                <input
                  name="customerEmail"
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                />
              </label>
            )}
            <label>
              Message <small>(optional)</small>
              <textarea name="message" rows={2} maxLength={2000} />
            </label>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button className="primary" disabled={busy}>
              {busy
                ? 'Submitting…'
                : visit
                  ? 'Send visit request'
                  : 'Send enquiry'}
              <ArrowRight size={17} />
            </button>
          </form>
        )}
      </Sheet>
    </>
  )
}
