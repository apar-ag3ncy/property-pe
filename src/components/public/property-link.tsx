'use client'

import Link, { useLinkStatus } from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { useRef, useState, type ComponentProps } from 'react'
import { rememberCover } from '@/components/ui/route-motion'

// Only remember an in-app transition in this tab. External visits and reloads
// start at Explore, and rates links stay free of the buyer's search history.
let previous: { source: string; destination: string } | undefined

export function PropertyBackLink() {
  const router = useRouter()
  return (
    <Link
      className="icon-button"
      aria-label="Back to properties"
      href="/"
      onNavigate={(event) => {
        const from = previous
        if (
          !from ||
          from.destination.split('#')[0] !== window.location.pathname
        )
          return
        event.preventDefault()
        if (
          from.destination ===
          window.location.pathname + window.location.hash
        )
          router.back()
        else router.replace(from.source)
      }}
    >
      <ArrowLeft size={21} />
    </Link>
  )
}

function Pending() {
  const { pending } = useLinkStatus()
  if (!pending) return null
  return (
    <span
      className="opening-property"
      role="status"
      aria-label="Opening property"
    />
  )
}

export function canPrefetch() {
  if (typeof navigator === 'undefined') return false
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string }
    }
  ).connection
  return !connection?.saveData && !connection?.effectiveType?.endsWith('2g')
}

// Only warm routes a visitor is about to open. Merely scrolling through
// listings shouldn't compete with loading their photos.
export function PropertyLink({
  children,
  ...props
}: Pick<
  ComponentProps<typeof Link>,
  'href' | 'className' | 'aria-label' | 'aria-describedby' | 'onClick' | 'children'
>) {
  const anchor = useRef<HTMLAnchorElement>(null)
  const [intent, setIntent] = useState(false)
  return (
    <Link
      {...props}
      ref={anchor}
      prefetch={intent}
      onNavigate={() => {
        rememberCover(anchor.current)
        const { pathname, search } = window.location
        previous =
          ['/', '/saved', '/visits'].includes(pathname) &&
          typeof props.href === 'string'
            ? { source: pathname + search, destination: props.href }
            : undefined
      }}
      onMouseEnter={() => setIntent(canPrefetch())}
      onFocus={() => setIntent(canPrefetch())}
      onPointerDown={(event) => {
        if (event.isPrimary && event.button === 0 && canPrefetch())
          setIntent(true)
      }}
    >
      {children}
      <Pending />
    </Link>
  )
}
