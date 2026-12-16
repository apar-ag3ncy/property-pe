'use client'

import { ArrowUpRight, MapPin } from 'lucide-react'
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import styles from './map-link.module.css'

export type PhotoLocation = {
  href: string
  label: string
  coordinates?: string
}

// An abstract street grid keeps the transition local. Only the listing's
// own location and coordinates appear in the caption.
export function MapPreview() {
  return (
    <span className={styles.preview} aria-hidden>
      <svg
        className={styles.grid}
        viewBox="0 0 360 260"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <g fill="currentColor" opacity=".11">
          <rect x="20" y="102" width="65" height="53" rx="5" />
          <rect x="100" y="18" width="43" height="56" rx="5" />
          <rect x="267" y="47" width="42" height="31" rx="5" />
          <rect x="314" y="96" width="24" height="66" rx="5" />
          <rect x="207" y="181" width="67" height="42" rx="5" />
          <rect x="145" y="190" width="35" height="31" rx="4" />
        </g>
        <g stroke="currentColor">
          <path
            d="M45 0V260 M144 0V260 M216 0V260 M315 0V260 M0 44H360 M0 130H360 M0 216H360"
            opacity=".24"
          />
          <path
            d="M92 0V260 M268 0V260 M0 84H360 M0 176H360"
            strokeWidth="3"
            opacity=".54"
          />
        </g>
        <g className={styles.traces} strokeLinecap="round" strokeLinejoin="round">
          <path pathLength="1" d="M0 176H92V130H180" />
          <path pathLength="1" d="M360 84H268V130H180" />
        </g>
      </svg>
      <MapPin className={styles.pin} size={27} />
    </span>
  )
}

export function MapLink({
  href,
  variant,
  label,
  coordinates,
  children,
}: {
  href: string
  variant: 'photo' | 'address' | 'locality'
  label?: string
  coordinates?: string
  children: ReactNode
}) {
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    if (!opening) return
    const reset = () => setOpening(false)
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset()
    }
    // Same-tab navigation keeps this a single tap even with pop-ups blocked.
    const navigate = window.setTimeout(() => window.location.assign(href), 420)
    // Restore the photo on Back and after a native Maps app hand-off.
    const fallback = window.setTimeout(reset, 2000)
    window.addEventListener('pageshow', onShow)
    document.addEventListener('visibilitychange', reset)
    return () => {
      window.clearTimeout(navigate)
      window.clearTimeout(fallback)
      window.removeEventListener('pageshow', onShow)
      document.removeEventListener('visibilitychange', reset)
    }
  }, [href, opening])

  function openMap(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    event.preventDefault()
    setOpening(true)
  }

  return (
    <a
      href={href}
      className={styles[variant]}
      data-map-link={variant}
      data-opening={opening || undefined}
      onClick={openMap}
    >
      {children}
      {variant === 'photo' && (
        <span className={styles.cue}>
          <MapPin size={15} aria-hidden />
          View map <ArrowUpRight size={14} aria-hidden />
        </span>
      )}
      {opening && variant !== 'locality' && (
        <span className={styles.reveal} aria-hidden>
          <MapPreview />
          {label && (
            <span className={styles.caption}>
              <strong>{label}</strong>
              {coordinates}
            </span>
          )}
        </span>
      )}
    </a>
  )
}
