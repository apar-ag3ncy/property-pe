'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  Compass,
  UserRound,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { toggleSaved, useSaved } from './local'
import { useState } from 'react'

const destinations = [
  { path: '/', label: 'Explore', icon: Compass },
  { path: '/saved', label: 'Saved', icon: Bookmark },
  { path: '/visits', label: 'Visits', icon: CalendarDays },
  { path: '/dashboard', label: 'Broker', icon: UserRound },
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
  return (
    <header className={back ? 'app-header property-header' : 'app-header'}>
      {back ? (
        <Link href="/" className="icon-button" aria-label="Back to explore">
          <ArrowLeft size={21} />
        </Link>
      ) : (
        <Link href="/" className="brand-home" aria-label="Property Pe home">
          <Image
            src="/brand/logo.png"
            width={62}
            height={55}
            alt="Property Pe"
          />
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
  const links = preview
    ? destinations.filter(({ path }) => path === '/' || path === '/saved')
    : destinations
  return (
    <nav className={className} aria-label="Main navigation">
      {links.map(({ path, label, icon: Icon }) => (
        <Link
          key={path}
          href={path}
          aria-current={current === path ? 'page' : undefined}
        >
          <span>
            <Icon size={21} strokeWidth={current === path ? 2.3 : 1.65} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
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
  const [failed, setFailed] = useState(false)
  return (
    <button
      className={'icon-button save-button' + (overlay ? ' overlay-btn' : '')}
      aria-label={
        (active ? 'Remove ' : 'Save ') +
        title +
        (active ? ' from saved homes' : '')
      }
      aria-pressed={active}
      onClick={() => setFailed(!toggleSaved(id))}
    >
      <Bookmark size={19} fill={active ? 'currentColor' : 'none'} />
      {failed && (
        <span role="alert" className="save-warning">
          Browser storage is unavailable.
        </span>
      )}
    </button>
  )
}
