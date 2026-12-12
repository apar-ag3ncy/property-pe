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
  '.agent-login',
  '.applied-filters button',
  '.gallery-controls button',
  '.emi-adjust',
  '.date-shortcuts button',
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
  '.bk-chips button',
  '.bk-scope button',
  '.bk-primary',
  '.bk-secondary',
  '.bk-desktop-nav a',
  '.bk-tabs a',
  '.share-sizes button',
  '.card-style-options button',
  '.bk-action-list button',
  '.bk-action-list a',
].join(',')

function control(event: MouseEvent) {
  if (!(event.target instanceof Element)) return
  const button = event.target.closest<HTMLElement>(controls)
  if (
    button &&
    !button.matches(':disabled, [aria-disabled="true"], [aria-busy="true"]')
  )
    return button
}

// Keep the press local to its origin. The pseudo-element never masks a focus
// ring, changes a button's contents or intercepts a swipe.
function press(button: HTMLElement, event?: PointerEvent) {
  const rect = button.getBoundingClientRect()
  const x = event ? event.clientX - rect.left : rect.width / 2
  const y = event ? event.clientY - rect.top : rect.height / 2
  button.style.setProperty('--press-x', x + 'px')
  button.style.setProperty('--press-y', y + 'px')
  if (button.hasAttribute('data-press')) {
    // Pseudo-element animations are included only with subtree enabled.
    for (const effect of button.getAnimations({ subtree: true })) {
      if (
        effect instanceof CSSAnimation &&
        effect.animationName === 'press-wave'
      )
        effect.currentTime = 0
    }
  } else {
    // Primary actions already use ::before for the directional hover fill.
    button.dataset.press = button.matches(
      '.primary, .bk-primary, .card-rates-link, .bk-workspace nav a',
    )
      ? 'after'
      : 'before'
  }
}

function clearPress(button: HTMLElement) {
  delete button.dataset.press
  button.style.removeProperty('--press-x')
  button.style.removeProperty('--press-y')
}

function finishPress(event: AnimationEvent) {
  if (
    event.animationName === 'press-wave' &&
    event.target instanceof HTMLElement
  )
    clearPress(event.target)
}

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
      function pointerPress(event: PointerEvent) {
        if (!event.isPrimary || event.button !== 0) return
        const button = control(event)
        if (button) press(button, event)
      }
      function respond(event: MouseEvent) {
        const button = control(event)
        if (!button) return
        if (event.detail === 0) press(button)
        const icon = button.querySelector(
          '.action-arrow, .style-swatch, .share-aspect, svg:not(.bk-spin)',
        )
        if (!icon) return
        active.get(icon)?.revert()
        const selected = button.hasAttribute('aria-pressed')
        const bookmark = button.matches('.save-button')
        const shift = button.matches(
          '.rail-arrow, .gallery-controls > div button, .lightbox-nav button',
        )
          ? button.matches(':first-child')
            ? 4
            : -4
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
      document.addEventListener('pointerdown', pointerPress, {
        capture: true,
        passive: true,
      })
      document.addEventListener('click', respond, true)
      document.addEventListener('animationend', finishPress)
      document.addEventListener('animationcancel', finishPress)
      release = () => {
        document.removeEventListener('pointerdown', pointerPress, true)
        document.removeEventListener('click', respond, true)
        document.removeEventListener('animationend', finishPress)
        document.removeEventListener('animationcancel', finishPress)
        document
          .querySelectorAll<HTMLElement>('[data-press]')
          .forEach(clearPress)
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
