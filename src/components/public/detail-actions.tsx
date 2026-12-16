'use client'

import { ActionArrow } from '@/components/ui/action-arrow'
import Image from 'next/image'
import Link from 'next/link'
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
  Phone,
} from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import {
  dateLabel,
  locationLabel,
  propertyPath,
  type HomeSummary,
} from '@/lib/presentation'
import { rememberVisit, track } from './local'
import { usePropertyCarousel } from './use-property-carousel'
import { CarouselPosition } from './carousel-position'
import { MapLink, type PhotoLocation } from './map-link'
import { coverSizes, photoProps } from './photo-sizes'
import { visitClock, visitTimeLabel } from './visit-time'
import contact from './contact-actions.module.css'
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
  location,
}: {
  images: string[]
  title: string
  location?: PhotoLocation
}) {
  const [zoom, setZoom] = useState(false)
  const { index, trackRef, marker, move, select, onScroll } = usePropertyCarousel(
    images.length,
  )
  if (!images.length) return null
  return (
    <div className="detail-media">
      <div className="detail-gallery">
        <div className="gallery-track" ref={trackRef} onScroll={onScroll}>
          {images.map((src, i) => {
            const photo = (
              <Image
                width={1000}
                height={800}
                sizes={coverSizes}
                {...photoProps(src)}
                className="property-photo"
                src={src}
                alt={title + ' · photograph ' + (i + 1)}
                fetchPriority={i === index ? 'high' : 'low'}
                loading={i === index ? 'eager' : 'lazy'}
              />
            )
            return location ? (
              <MapLink
                key={src}
                href={location.href}
                variant="photo"
                label={location.label}
                coordinates={location.coordinates}
              >
                {photo}
              </MapLink>
            ) : (
              <button
                onClick={() => {
                  move(i)
                  setZoom(true)
                }}
                key={src}
                aria-label={'Enlarge photograph ' + (i + 1)}
              >
                {photo}
              </button>
            )
          })}
        </div>
        <CarouselPosition count={images.length} marker={marker} />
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
                {...photoProps(src)}
                alt=""
                loading="lazy"
                fetchPriority="low"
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
            fetchPriority={i === index ? 'high' : 'low'}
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
function VisitSchedule({
  clearError,
  disabled,
  invalidField,
}: {
  clearError: () => void
  disabled: boolean
  invalidField: string
}) {
  const [today] = useState(() => visitClock().date)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const tomorrow = new Date(today + 'T00:00:00Z')
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  const nextDay = tomorrow.toISOString().slice(0, 10)
  return (
    <fieldset className="visit-schedule" disabled={disabled}>
      <legend>Preferred visit</legend>
      <div className="date-shortcuts">
        {[today, nextDay].map((day, i) => (
          <button
            type="button"
            key={day}
            aria-pressed={date === day}
            onClick={() => {
              clearError()
              setDate(day)
            }}
          >
            {i === 0 ? 'Today' : 'Tomorrow'}
          </button>
        ))}
      </div>
      <div className="form-split">
        <label>
          Preferred date
          <input
            required
            type="date"
            name="preferredDate"
            aria-invalid={invalidField === 'preferredDate'}
            min={today}
            value={date}
            onChange={({ target }) => setDate(target.value)}
          />
        </label>
        <label>
          Preferred time (IST)
          <input
            required
            type="time"
            name="preferredTime"
            aria-invalid={invalidField === 'preferredTime'}
            value={time}
            onChange={({ target }) => setTime(target.value)}
          />
        </label>
      </div>
      <p>Times are in India. The agent will confirm availability.</p>
    </fieldset>
  )
}

function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" aria-hidden>
      <path
        d="M3.6 17.1a9.75 9.75 0 1 1 3.58 3.42L2 22l1.6-4.9Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        fill="currentColor"
        d="M8.85 6.75c.36 0 .53.1.69.5l.98 2.32c.14.34.08.54-.12.81l-.77.95c-.17.2-.16.38-.01.64a8.31 8.31 0 0 0 3.85 3.26c.28.12.48.1.67-.14l1.06-1.29c.21-.26.42-.31.74-.17l2.21 1.06c.37.18.45.33.41.71-.16 1.63-1.39 2.49-2.92 2.49-2.49 0-5.5-1.98-7.32-4.37-1.12-1.47-1.73-2.68-1.73-3.89 0-1.46 1.02-2.88 1.87-2.88Z"
      />
    </svg>
  )
}

export function ContactActions({
  property: p,
  phone,
  sandip,
  whatsapp,
  siteUrl,
}: {
  property: HomeSummary
  phone: string
  sandip: boolean
  whatsapp: string
  siteUrl: string
}) {
  const [mode, setMode] = useState<'enquiry' | 'visit' | null>(null),
    [receipt, setReceipt] = useState<{ when: string; saved: boolean } | null>(
      null,
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [invalidField, setInvalidField] = useState('')
  const confirmation = useRef<HTMLSpanElement>(null)
  const done = !!receipt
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
  function clearError() {
    setInvalidField('')
    setError('')
  }
  const warning = error && (
    <p role="alert" className="form-error">
      {error}
    </p>
  )
  const start = (v: 'visit' | 'enquiry') => {
    setReceipt(null)
    clearError()
    setMode(v)
  }
  function close() {
    if (!busy) setMode(null)
  }
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const element = e.currentTarget
    const form = Object.fromEntries(new FormData(element))
    function invalid(name: string, message: string) {
      const field = element.elements.namedItem(name)
      if (field instanceof HTMLInputElement) field.focus()
      setInvalidField(name)
      setError(message)
    }
    if (String(form.customerName).trim().length < 2)
      return invalid(
        'customerName',
        'Enter at least two characters for your name.',
      )
    const number = String(form.customerPhone).trim()
    if (
      !/^\+?[\d\s()-]+$/.test(number) ||
      !/^\d{7,15}$/.test(number.replace(/\D/g, ''))
    )
      return invalid(
        'customerPhone',
        'Enter a phone number with 7 to 15 digits.',
      )
    const date = String(form.preferredDate)
    const time = String(form.preferredTime)
    const now = visitClock()
    if (visit && date < now.date)
      return invalid('preferredDate', 'Choose today or a later date in India.')
    if (visit && date === now.date && time <= now.time)
      return invalid(
        'preferredTime',
        'Choose a future time in India or select another day.',
      )
    setBusy(true)
    clearError()
    try {
      const res = await fetch(visit ? '/api/site-visits' : '/api/enquiries', {
        method: 'POST',
        signal: AbortSignal.timeout(20000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, propertyId: p.id }),
      })
      const obj = await res.json().catch(() => null)
      if (!res.ok || !obj?.data?.id) {
        setError(
          typeof obj?.error === 'string'
            ? obj.error
            : 'We couldn’t confirm your request. Please try again.',
        )
        return
      }
      const saved =
        visit &&
        rememberVisit({
          id: obj.data.id,
          slug: p.slug,
          title: p.title,
          date,
          time,
        })
      setReceipt({
        saved,
        when: visit ? dateLabel(date) + ' · ' + visitTimeLabel(time) : '',
      })
    } catch {
      setError(
        'We couldn’t confirm your request. Check your connection and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  const visitButton = (
    <button
      type="button"
      className={contact.visit}
      aria-haspopup="dialog"
      onClick={() => start('visit')}
    >
      <CalendarDays size={19} aria-hidden /> Request a visit
    </button>
  )
  const message = `Hi, I’m interested in ${p.title}. Is it available?\n${siteUrl}${propertyPath(p.slug)}`
  return (
    <>
      <div className={contact.dock}>
        {phone ? (
          <a
            className={contact.call}
            href={'tel:' + phone.replace(/[^+\d]/g, '')}
            title={phone}
            onClick={() => track(p.id, 'call')}
          >
            {sandip ? (
              <>
                <span className={contact.portrait} aria-hidden>
                  {[contact.suit, contact.head].map((layer) => (
                    <Image
                      key={layer}
                      className={layer}
                      src="/brand/sandip-lion.png"
                      width={80}
                      height={144}
                      alt=""
                      loading="eager"
                      fetchPriority="low"
                    />
                  ))}
                </span>
                <span className={contact.name}>
                  <span><Phone size={13} aria-hidden /> Call</span>
                  Sandipbhai
                </span>
              </>
            ) : (
              <><Phone size={18} aria-hidden /> Call agent</>
            )}
          </a>
        ) : visitButton}
        {whatsapp ? (
          <a
            className={contact.whatsapp}
            onClick={() => track(p.id, 'whatsapp')}
            href={'https://wa.me/' + whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(message)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppMark /> WhatsApp
          </a>
        ) : (
          <button
            type="button"
            className={contact.enquire}
            aria-haspopup="dialog"
            onClick={() => start('enquiry')}
          >
            <Mail size={18} aria-hidden /> Enquire
          </button>
        )}
      </div>
      {phone && visitButton}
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
          <div className="success-body request-success">
            <span ref={confirmation} className="done-mark">
              <Check />
            </span>
            <div role="status">
              <strong>{p.title}</strong>
              {receipt.when && <p>{receipt.when}</p>}
              <p>
                {visit
                  ? 'Awaiting confirmation from the agent.'
                  : 'Your enquiry has been sent to the agent.'}
              </p>
              {visit && !receipt.saved && (
                <p>This browser couldn’t save a copy.</p>
              )}
            </div>
            <div className="request-actions">
              {receipt.saved && (
                <Link className="secondary" href="/visits">
                  <CalendarDays size={17} /> View requests
                </Link>
              )}
              <button className="primary" onClick={close}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form
            className="public-form request-form"
            onSubmit={send}
            onInput={clearError}
            aria-busy={busy}
          >
            <p className="form-property">
              {[p.title, locationLabel(p)].filter(Boolean).join(' · ')}
            </p>
            <label>
              Your name
              <input
                required
                minLength={2}
                maxLength={100}
                name="customerName"
                disabled={busy}
                aria-invalid={invalidField === 'customerName'}
                autoComplete="name"
                placeholder="Full name"
              />
            </label>
            {invalidField === 'customerName' && warning}
            <label>
              Phone number
              <input
                required
                type="tel"
                inputMode="tel"
                name="customerPhone"
                disabled={busy}
                aria-invalid={invalidField === 'customerPhone'}
                maxLength={24}
                autoComplete="tel"
                placeholder="+91"
              />
            </label>
            {invalidField === 'customerPhone' && warning}
            {visit ? (
              <VisitSchedule
                disabled={busy}
                clearError={clearError}
                invalidField={invalidField}
              />
            ) : (
              <label>
                Email <small>(optional)</small>
                <input
                  name="customerEmail"
                  disabled={busy}
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                />
              </label>
            )}
            {invalidField.startsWith('preferred') && warning}
            <label>
              Message <small>(optional)</small>
              <textarea
                disabled={busy}
                name="message"
                rows={2}
                maxLength={2000}
              />
            </label>
            {!invalidField && warning}
            <button className="primary" disabled={busy}>
              {busy
                ? 'Submitting…'
                : visit
                  ? 'Send visit request'
                  : 'Send enquiry'}
              <ActionArrow />
            </button>
          </form>
        )}
      </Sheet>
    </>
  )
}
