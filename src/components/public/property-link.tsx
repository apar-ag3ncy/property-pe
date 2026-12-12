'use client'

import Link, { useLinkStatus } from 'next/link'
import { useState, type ComponentProps } from 'react'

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
      onMouseEnter={() => setIntent(true)}
      onFocus={() => setIntent(true)}
    >
      {children}
      <Pending />
    </Link>
  )
}
