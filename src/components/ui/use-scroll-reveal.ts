'use client'

import { useEffect, useRef } from 'react'

// Skip the initial viewport and anything restored above it on back navigation.
// A small lift is reserved for content arriving from below, once per result set.
export function useScrollReveal<T extends HTMLElement = HTMLElement>(
  selector: string,
  resultsKey: string,
) {
  const root = useRef<T>(null)
  useEffect(() => {
    const grid = root.current
    if (!grid || !('IntersectionObserver' in window)) return
    let disposed = false
    let cleanup: (() => void) | undefined
    void import('gsap')
      .then(({ gsap }) => {
        if (disposed) return
        const mm = gsap.matchMedia()
        mm.add(
          '(prefers-reduced-motion: no-preference)',
          (context) => {
            const waiting = new WeakSet<Element>()
            context.add('reveal', (items: Element[]) => {
              gsap.fromTo(
                items,
                { y: 12, opacity: 0.74 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.48,
                  ease: 'power3.out',
                  stagger: {
                    amount: Math.min(0.15, (items.length - 1) * 0.05),
                  },
                  clearProps: 'transform,opacity',
                },
              )
            })
            const observer = new IntersectionObserver(
              (entries) => {
                const items: Element[] = []
                for (const entry of entries) {
                  if (
                    !entry.isIntersecting &&
                    entry.boundingClientRect.top >=
                      (entry.rootBounds?.bottom ?? window.innerHeight)
                  ) {
                    waiting.add(entry.target)
                    continue
                  }
                  observer.unobserve(entry.target)
                  if (entry.isIntersecting && waiting.has(entry.target))
                    items.push(entry.target)
                }
                if (items.length) context.reveal(items)
              },
              { rootMargin: '0px 0px -22px' },
            )
            grid
              .querySelectorAll(selector)
              .forEach((item) => observer.observe(item))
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
  }, [selector, resultsKey])
  return root
}
