'use client'
import Link, { useLinkStatus } from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  ArrowUpRight,
  Bookmark,
  CalendarDays,
  Compass,
  Check,
  Undo2,
  X,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { preload } from 'react-dom'
import { setSaved, useSaved } from './local'
import { canPrefetch, PropertyBackLink } from './property-link'

const destinations = [
  { path: '/', label: 'Explore', icon: Compass },
  { path: '/saved', label: 'Saved', icon: Bookmark },
  { path: '/visits', label: 'Visits', icon: CalendarDays },
]

export function BrandHeader({
  children,
  back = false,
  preview = false,
}: {
  children?: ReactNode
  back?: boolean
  preview?: boolean
}) {
  for (const weight of ['regular', 'bold']) {
    preload('/brand/din-' + weight + '.woff', {
      as: 'font', type: 'font/woff', crossOrigin: 'anonymous',
    })
  }
  return (
    <header className={back ? 'app-header property-header' : 'app-header'}>
      {back ? (
        <PropertyBackLink />
      ) : (
        <Link href="/" className="brand-home" aria-label="Property Pe home">
          <Image
            src="/brand/logo.png"
            width={44}
            height={39}
            loading="eager"
            alt="Property Pe"
          />
          <span aria-hidden>Property Pe</span>
        </Link>
      )}
      {back && (
        <Link href="/" className="detail-logo">
          <Image
            src="/brand/logo.png"
            alt="Property Pe"
            width={53}
            height={47}
          />
        </Link>
      )}
      <Navigation className="header-tabs" preview={preview} />
      {children}
      {/* Leave the public document and its analytics behind on agent entry. */}
      {!back && (
        <a className="agent-login" href="/login">
          Agent login <ArrowUpRight size={15} />
        </a>
      )}
      <SaveNotice />
    </header>
  )
}
function Navigation({
  className,
  preview,
}: {
  className: string
  preview: boolean
}) {
  const current = usePathname()
  const saved = useSaved()
  const [intent, setIntent] = useState<string>()
  const links = preview
    ? destinations.filter(({ path }) => path !== '/visits')
    : destinations
  return (
    <nav className={className} aria-label="Main navigation">
      {links.map(({ path, label, icon: Icon }) => (
        <Link
          key={path}
          href={path}
          prefetch={current !== path && intent === path}
          onMouseEnter={() => canPrefetch() && setIntent(path)}
          onFocus={() => canPrefetch() && setIntent(path)}
          onPointerDown={() => canPrefetch() && setIntent(path)}
          aria-current={current === path ? 'page' : undefined}
        >
          {current === path && <i className="tab-surface" aria-hidden />}
          <span>
            <Icon size={21} strokeWidth={current === path ? 2.3 : 1.65} />
            {path === '/saved' && saved.length > 0 && (
              <b key={saved.length} className="saved-badge" aria-hidden>
                {saved.length > 99 ? '99+' : saved.length}
              </b>
            )}
          </span>
          {label}
          <OpeningPage />
        </Link>
      ))}
    </nav>
  )
}
function OpeningPage() {
  const { pending } = useLinkStatus()
  return (
    pending && (
      <i role="status" aria-label="Opening page" className="opening-property" />
    )
  )
}

type SavedChange = {
  id: string
  title: string
  saved: boolean
  failed?: boolean
}

// Mount above the results. Removing a saved card unmounts its own button.
function SaveNotice() {
  const [change, setChange] = useState<SavedChange>()
  useEffect(() => {
    function receive(event: Event) {
      setChange((event as CustomEvent<SavedChange>).detail)
    }
    window.addEventListener('pp:bookmark', receive)
    return () => window.removeEventListener('pp:bookmark', receive)
  }, [])
  useEffect(() => {
    if (!change) return
    const timer = window.setTimeout(() => setChange(undefined), 4800)
    return () => window.clearTimeout(timer)
  }, [change])
  if (!change) return null
  return (
    <div className="saved-notice">
      <span role="status">
        {change.failed ? (
          'Storage unavailable on this device.'
        ) : (
          <>
            {change.saved ? <Check key={change.id} size={18} /> : <Bookmark size={16} />}
            <span>
              {change.saved ? 'Saved ' : 'Removed '}
              {change.title}
            </span>
          </>
        )}
      </span>
      {!change.failed && (
        <button
          onClick={() => {
            if (setSaved(change.id, !change.saved)) setChange(undefined)
            else setChange({ ...change, failed: true })
          }}
        >
          <Undo2 size={16} />
          Undo
        </button>
      )}
      <button
        aria-label="Dismiss notification"
        onClick={() => setChange(undefined)}
      >
        <X size={17} />
      </button>
    </div>
  )
}
export function BottomTabs({ preview = false }: { preview?: boolean }) {
  return <Navigation className="bottom-tabs" preview={preview} />
}
export function SaveButton({
  id,
  title,
  overlay = false,
}: {
  id: string
  title: string
  overlay?: boolean
}) {
  const active = useSaved().includes(id)
  return (
    <button
      className={'icon-button save-button' + (overlay ? ' overlay-btn' : '')}
      aria-label={
        (active ? 'Remove ' : 'Save ') +
        title +
        (active ? ' from saved homes' : '')
      }
      aria-pressed={active}
      onClick={() => {
        const failed = !setSaved(id, !active)
        window.dispatchEvent(
          new CustomEvent<SavedChange>('pp:bookmark', {
            detail: { id, title, saved: !active, failed },
          }),
        )
      }}
    >
      <Bookmark size={19} fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}
