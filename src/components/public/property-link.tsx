'use client'

import Link, { useLinkStatus } from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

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

// Fully prefetch a dynamic listing only on intent. Keep long result grids
// from fetching the details of every property as the user scrolls.
export function PropertyLink({
  children,
  ...props
}: Pick<
  ComponentProps<typeof Link>,
  'href' | 'className' | 'aria-label' | 'children'
>) {
  const [intent, setIntent] = useState(false)
  return (
    <Link
      {...props}
      prefetch={intent ? true : false}
      onNavigate={() => {
        const { pathname, search } = window.location
        previous =
          ['/', '/saved', '/visits'].includes(pathname) &&
          typeof props.href === 'string'
            ? { source: pathname + search, destination: props.href }
            : undefined
      }}
      onMouseEnter={() => setIntent(true)}
      onFocus={() => setIntent(true)}
    >
      {children}
      <Pending />
    </Link>
  )
}
