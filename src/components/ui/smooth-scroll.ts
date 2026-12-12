import Lenis from 'lenis'

function connectScroll() {
  const lenis = new Lenis({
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
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  let disconnect: (() => void) | undefined
  function sync() {
    disconnect?.()
    disconnect = motion.matches ? connectScroll() : undefined
  }
  sync()
  motion.addEventListener('change', sync)
  return () => {
    motion.removeEventListener('change', sync)
    disconnect?.()
  }
}
