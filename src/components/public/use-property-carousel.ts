'use client'

import { useLayoutEffect, useRef, useState, type UIEvent } from 'react'
import './property-carousel.css'

function alignSlide(
  list: HTMLElement,
  index: number,
  behavior: ScrollBehavior,
) {
  const first = list.firstElementChild as HTMLElement | null
  const slide = list.children[index] as HTMLElement | undefined
  if (!first || !slide) return null
  const left = slide.offsetLeft - first.offsetLeft
  list.scrollTo({ left, behavior })
  return behavior === 'smooth' ? left : null
}

export function usePropertyCarousel(
  count: number,
  initialIndex = 0,
  onChange?: (index: number) => void,
) {
  const trackRef = useRef<HTMLDivElement>(null)
  const position = useRef({ width: 0, step: 0, index: initialIndex })
  const target = useRef<number | null>(null)
  const [index, setIndex] = useState(initialIndex)

  useLayoutEffect(() => {
    const list = trackRef.current
    if (!list) return
    const release = () => {
      target.current = null
    }
    const restoreSelection = () => {
      release()
      const first = list.children[0] as HTMLElement | undefined
      const second = list.children[1] as HTMLElement | undefined
      position.current.step =
        first && second ? second.offsetLeft - first.offsetLeft : 0
      position.current.width = list.clientWidth
      alignSlide(list, Math.min(position.current.index, count - 1), 'instant')
    }
    restoreSelection()
    const observer = new ResizeObserver(() => {
      if (list.clientWidth !== position.current.width) restoreSelection()
    })
    observer.observe(list)
    // A manual gesture takes control immediately, even midway through a glide.
    const events = ['pointerdown', 'wheel', 'keydown', 'scrollend']
    events.forEach((event) =>
      list.addEventListener(event, release, { passive: true }),
    )
    return () => {
      observer.disconnect()
      events.forEach((event) => list.removeEventListener(event, release))
    }
  }, [count])

  function update(to: number) {
    if (position.current.index === to) return
    position.current.index = to
    setIndex(to)
    onChange?.(to)
  }

  function move(to: number, behavior: ScrollBehavior = 'instant') {
    const list = trackRef.current
    if (!list || to < 0 || to >= count) return
    // Consecutive taps start from the requested slide, not an in-between frame.
    update(to)
    target.current = alignSlide(list, to, behavior)
  }

  function select(to: number) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    move(to, reduce ? 'instant' : 'smooth')
  }

  function onScroll(event: UIEvent<HTMLDivElement>) {
    const list = event.currentTarget
    // The resize observer restores the selected slide after the layout changes.
    if (list.clientWidth !== position.current.width || count < 2) return
    const step = position.current.step
    if (step <= 0) return
    if (target.current !== null) {
      if (Math.abs(list.scrollLeft - target.current) > 1) return
      target.current = null
    }
    const next = Math.max(
      0,
      Math.min(count - 1, Math.round(list.scrollLeft / step)),
    )
    update(next)
  }

  return {
    trackRef,
    index: Math.max(0, Math.min(index, count - 1)),
    move,
    select,
    onScroll,
  }
}
