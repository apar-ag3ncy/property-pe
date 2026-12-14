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
  MessageCircle,
  Phone,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react'
import { Sheet } from '@/components/ui/sheet'
import {
  dateLabel,
  defaultLoanTerms,
  emiEstimate,
  loanTermsLabel,
  locationLabel,
  rupees,
  type HomeSummary,
} from '@/lib/presentation'
import { rememberVisit, track } from './local'
import { usePropertyCarousel } from './use-property-carousel'
import { CarouselPosition } from './carousel-position'
import { coverSizes } from './photo-sizes'
import { visitClock, visitTimeLabel } from './visit-time'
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
  const { index, trackRef, marker, move, select, onScroll } = usePropertyCarousel(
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
                sizes={coverSizes}
                unoptimized={src.startsWith('/api/')}
                className="property-photo"
                src={src}
                alt={title + ' · photograph ' + (i + 1)}
                fetchPriority={i === index ? 'high' : 'low'}
                loading={i === index ? 'eager' : 'lazy'}
              />
            </button>
          ))}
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
                unoptimized={src.startsWith('/api/')}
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
const loanSliders = [
  ['downPaymentPercent', 'Down payment', 5, 95, 1, '%'],
  ['annualInterestPercent', 'Annual interest', 0, 20, 0.1, '%'],
  ['loanYears', 'Loan term', 2, 35, 1, ' years'],
] as const

export function EmiIllustration({ property }: { property: HomeSummary }) {
  const [open, setOpen] = useState(false)
  const [terms, setTerms] = useState(defaultLoanTerms)
  const estimate = emiEstimate(property, terms)
  if (!estimate) return null
  const monthly = '₹' + estimate.monthly.toLocaleString('en-IN')
  const upfront = rupees(estimate.downPayment) + ' upfront'
  const loan = rupees(estimate.loan) + ' loan'
  return (
    <div className="emi-illustration">
      <div className="emi-heading">
        <div>
          <span>Estimated EMI</span>
          <b>
            {monthly}
            <small>/month</small>
          </b>
        </div>
        <button className="emi-adjust" onClick={() => setOpen(true)}>
          <SlidersHorizontal size={15} /> Adjust EMI
        </button>
      </div>
      <p>{loanTermsLabel(terms)}</p>
      <span className="emi-split">
        {upfront} · {loan}
      </span>
      <Sheet open={open} onOpenChange={setOpen} title="Adjust EMI">
        <div className="emi-calculator">
          <div className="emi-total" aria-live="polite" aria-atomic="true">
            <span>Estimated monthly payment</span>
            <b>{monthly}</b>
            <div className="emi-meter" aria-hidden="true">
              <span
                style={{ transform: `scaleX(${terms.downPaymentPercent / 100})` }}
              />
            </div>
            <div className="emi-split">
              <span>{upfront}</span> <span>{loan}</span>
            </div>
          </div>
          {loanSliders.map(([key, label, min, max, step, suffix]) => (
            <label key={key}>
              <span>{label}</span>
              <b>
                {terms[key]}
                {suffix}
              </b>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                aria-label={label}
                aria-valuetext={terms[key] + suffix}
                value={terms[key]}
                onChange={({ target }) =>
                  setTerms({ ...terms, [key]: target.valueAsNumber })
                }
              />
            </label>
          ))}
          <p>
            Illustration for {property.title}. Actual lender terms may vary.
          </p>
          <div className="request-actions">
            <button
              className="secondary"
              disabled={loanSliders.every(
                ([key]) => terms[key] === defaultLoanTerms[key],
              )}
              onClick={() => setTerms(defaultLoanTerms)}
            >
              <RotateCcw size={16} /> Reset
            </button>
            <button className="primary" onClick={() => setOpen(false)}>
              Done <Check size={17} />
            </button>
          </div>
        </div>
      </Sheet>
    </div>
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
  const contact = Boolean(phone || whatsapp)
  return (
    <>
      <div className="contact-bar">
        <button className="secondary" onClick={() => start('enquiry')}>
          <Mail size={17} /> Enquire
        </button>
        <button className="primary" onClick={() => start('visit')}>
          <CalendarDays size={17} /> Request a visit
        </button>
      </div>
      {contact && (
        <div className="inline-request">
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
