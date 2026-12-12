'use client'

import { useEffect } from 'react'
import { enableSmoothScroll } from './smooth-scroll'

// Keep native click, focus and scroll handling. Animate only the artwork, so
// the hit area stays put even during rapid taps and keyboard navigation.
const controls = [
  '.icon-button',
  '.primary',
  '.card-rates-link',
  '.map-switch',
  '.area-map-expand',
  '.secondary',
  '.type-tabs button',
  '.rail-arrow',
  '.filter-button',
  '.location-pill',
  '.area-list button',
  '.area-map-controls button',
  '.area-map-group button',
  '.compare-button',
  '.saved-notice button',
  '.clear-search',
  '.share-wa-link',
  '.bottom-tabs a',
  '.header-tabs a',
  '.bk-round',
  '.bk-primary',
  '.bk-secondary',
  '.bk-desktop-nav a',
  '.bk-tabs a',
  '.share-sizes button',
  '.card-style-options button',
  '.bk-action-list button',
  '.bk-action-list a',
].join(',')

export function AppMotion() {
  useEffect(enableSmoothScroll, [])

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    let release: (() => void) | undefined
    let disposed = false
    let loading = false

    async function sync() {
      if (!motion.matches) {
        release?.()
        release = undefined
        return
      }
      if (loading || release) return
      loading = true
      const animation = await import('gsap').catch(() => null)
      loading = false
      if (!animation || disposed || !motion.matches) return
      const { gsap } = animation
      const active = new Map<Element, gsap.core.Tween>()
      function respond(event: MouseEvent) {
        if (!(event.target instanceof Element)) return
        const button = event.target.closest(controls)
        if (!button || button.matches(':disabled, [aria-busy="true"]')) return
        const icon = button.querySelector(
          '.action-arrow, .style-swatch, .share-aspect, svg:not(.bk-spin)',
        )
        if (!icon) return
        active.get(icon)?.revert()
        const selected = button.hasAttribute('aria-pressed')
        const bookmark = button.matches('.save-button')
        const shift = button.matches('.rail-arrow')
          ? (button.matches(':first-child') ? 4 : -4)
          : 0
        const tween = gsap.fromTo(
          icon,
          {
            scale: bookmark ? 0.68 : selected ? 0.79 : 0.88,
            x: shift,
            y: bookmark ? -4 : selected || shift ? 0 : 1.5,
            transformOrigin: '50% 50%',
          },
          {
            scale: 1,
            x: 0,
            y: 0,
            duration: bookmark ? 0.34 : selected ? 0.24 : 0.18,
            ease: selected ? 'back.out(1.6)' : 'power2.out',
            clearProps: 'transform,transformOrigin',
            onComplete: () => {
              active.delete(icon)
            },
          },
        )
        active.set(icon, tween)
      }
      document.addEventListener('click', respond, true)
      release = () => {
        document.removeEventListener('click', respond, true)
        for (const tween of active.values()) tween.revert()
        active.clear()
      }
    }
    void sync()
    motion.addEventListener('change', sync)
    return () => {
      disposed = true
      motion.removeEventListener('change', sync)
      release?.()
    }
  }, [])
  return null
}
