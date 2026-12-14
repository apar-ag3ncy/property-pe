'use client'

import Script from 'next/script'
import { useState } from 'react'

// This is the public snippet ID for the production hostname, not an API key.
const beacon = { token: '051d1e8756a341b4a2bc192104ba0521' }

export function CloudflareAnalytics() {
  // Decide once per document. The beacon observes subsequent public SPA
  // navigations itself, and must never start inside an agent session.
  const [enabled] = useState(() => {
    if (typeof window === 'undefined') return false
    const { origin, pathname } = window.location
    return (
      origin === 'https://property-pe-tau.vercel.app' &&
      (['/', '/saved', '/visits'].includes(pathname) || /^\/p\/[^/]+$/.test(pathname))
    )
  })

  if (!enabled) return null
  return (
    <Script
      strategy="afterInteractive"
      type="module"
      crossOrigin="anonymous"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify(beacon)}
    />
  )
}
