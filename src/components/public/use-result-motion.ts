'use client'

import { useEffect, useRef } from 'react'

// Only reveal photos entering from below. No scroll listeners, no hidden
// controls or text, and no entrance animation on initial in-view content.
export function useResultMotion(resultsKey: string) {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const grid = root.current
    if (!grid || !('IntersectionObserver' in window)) return
    let disposed = false
    let cleanup: (() => void) | undefined
    const motion = matchMedia('(prefers-reduced-motion: no-preference)')
    if (!motion.matches) return
    void import('gsap')
      .then(({ gsap }) => {
        if (disposed) return
        const mm = gsap.matchMedia()
        mm.add(
          '(prefers-reduced-motion: no-preference)',
          (context) => {
            const waiting = new WeakSet<Element>()
            context.add('reveal', (photos: Element[]) => {
              gsap.fromTo(
                photos,
                { y: 7, opacity: 0.74 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.26,
                  ease: 'power2.out',
                  stagger: 0.025,
                  clearProps: 'transform,opacity',
                },
              )
            })
            const observer = new IntersectionObserver((entries) => {
              const photos: Element[] = []
              for (const entry of entries) {
                if (
                  !entry.isIntersecting &&
                  entry.boundingClientRect.top >= window.innerHeight
                ) {
                  waiting.add(entry.target)
                  continue
                }
                observer.unobserve(entry.target)
                if (entry.isIntersecting && waiting.has(entry.target))
                  photos.push(entry.target)
              }
              if (photos.length) context.reveal(photos)
            })
            grid
              .querySelectorAll('.compact-pic')
              .forEach((pic) => observer.observe(pic))
            return () => observer.disconnect()
          },
          grid,
        )
        cleanup = () => mm.revert()
      })
      .catch(() => {})
    return () => {
      disposed = true
      cleanup?.()
    }
  }, [resultsKey])
  return root
}
