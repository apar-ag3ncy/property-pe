import type Lenis from 'lenis'

function connectScroll(Scroll: typeof Lenis) {
  const lenis = new Scroll({
    autoRaf: true,
    lerp: 0.18,
    stopInertiaOnNavigate: true,
    // Keep native touch momentum, pinch zoom and horizontal photo snapping.
    syncTouch: false,
    virtualScroll: ({ deltaX, deltaY, event }) =>
      !event.defaultPrevented && Math.abs(deltaY) >= Math.abs(deltaX),
    prevent: (node) => node.tagName === 'TEXTAREA',
  })

  // Public Radix sheets and the workspace's modal dialogs lock the body in
  // different ways. Cancel any pending glide as soon as either lock appears.
  function syncLock() {
    const { body } = document
    if (
      body.hasAttribute('data-scroll-locked') ||
      body.style.overflow === 'hidden'
    )
      lenis.stop()
    else lenis.start()
  }
  const locks = new MutationObserver(syncLock)
  locks.observe(document.body, {
    attributeFilter: ['data-scroll-locked', 'style'],
  })
  syncLock()

  // Hand control back as soon as someone taps, uses the keyboard or goes back.
  function interrupt() {
    if (lenis.isScrolling === 'smooth')
      lenis.scrollTo(window.scrollY, { immediate: true })
  }
  window.addEventListener('popstate', interrupt)
  window.addEventListener('pointerdown', interrupt, { passive: true })
  window.addEventListener('keydown', interrupt)
  return () => {
    window.removeEventListener('popstate', interrupt)
    window.removeEventListener('pointerdown', interrupt)
    window.removeEventListener('keydown', interrupt)
    locks.disconnect()
    lenis.destroy()
  }
}

export function enableSmoothScroll() {
  // Touch scrolling is native. Avoid loading or running a wheel animation
  // loop on phones, including when the page is sitting still.
  const motion = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)')
  let disposed = false
  let disconnect: (() => void) | undefined
  function sync() {
    disconnect?.()
    disconnect = undefined
    if (!motion.matches) return
    void import('lenis').then(({ default: Scroll }) => {
      if (!disposed && motion.matches && !disconnect)
        disconnect = connectScroll(Scroll)
    }).catch(() => {}) // Keep native scrolling if the optional chunk fails.
  }
  sync()
  motion.addEventListener('change', sync)
  return () => {
    disposed = true
    motion.removeEventListener('change', sync)
    disconnect?.()
  }
}
