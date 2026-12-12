'use client'

import {
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type UIEvent,
} from 'react'
import { enableMouseDrag } from './carousel-drag'
import { usePhotoMotion } from './use-photo-motion'
import './property-carousel.css'

function alignSlide(
  list: HTMLElement,
  index: number,
  behavior: ScrollBehavior,
  glide?: (left: number) => void,
) {
  const first = list.firstElementChild as HTMLElement | null
  const slide = list.children[index] as HTMLElement | undefined
  if (!first || !slide) return null
  const left = slide.offsetLeft - first.offsetLeft
  if (behavior === 'smooth' && glide) glide(left)
  else list.scrollTo({ left, behavior })
  return behavior === 'smooth' ? left : null
}

export function usePropertyCarousel(
  count: number,
  initialIndex = 0,
  onChange?: (index: number) => void,
) {
  const trackRef = useRef<HTMLDivElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const position = useRef({ width: 0, step: 0, index: initialIndex })
  const target = useRef<number | null>(null)
  const [index, setIndex] = useState(initialIndex)
  const selectFromDrag = useEffectEvent((to: number) => select(to))
  const motion = usePhotoMotion(trackRef, count)

  useLayoutEffect(() => {
    const list = trackRef.current
    if (!list) return
    const release = (event?: Event) => {
      // Programmatic scrollLeft writes can each produce a scrollend.
      if (event?.type === 'scrollend' && list.hasAttribute('data-gliding'))
        return
      motion.current?.cancel()
      target.current = null
    }
    const restoreSelection = () => {
      release()
      const first = list.children[0] as HTMLElement | undefined
      const second = list.children[1] as HTMLElement | undefined
      // Preserve fractional slide widths so the marker stays accurate even
      // late in a long result set.
      position.current.step =
        first && second
          ? second.getBoundingClientRect().left -
            first.getBoundingClientRect().left
          : 0
      position.current.width = list.clientWidth
      const current = Math.min(position.current.index, count - 1)
      alignSlide(list, current, 'instant')
      positionMarker(marker.current, current, count)
      motion.current?.swipe(current)
    }
    restoreSelection()
    const observer = new ResizeObserver(() => {
      if (list.clientWidth !== position.current.width) restoreSelection()
    })
    observer.observe(list)
    const unbind =
      count > 1
        ? enableMouseDrag(list, () => position.current.step, selectFromDrag)
        : undefined
    // A manual gesture takes control immediately, even midway through a glide.
    const events = ['pointerdown', 'wheel', 'keydown', 'scrollend']
    events.forEach((event) =>
      list.addEventListener(event, release, { passive: true }),
    )
    return () => {
      observer.disconnect()
      unbind?.()
      events.forEach((event) => list.removeEventListener(event, release))
    }
  }, [count, motion])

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
    if (behavior === 'instant') motion.current?.cancel()
    target.current = alignSlide(list, to, behavior, motion.current?.glide)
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
    // Animate actual travel even during a multi-slide jump from the map.
    const raw = list.scrollLeft / step
    const nearest = Math.round(raw)
    const progress = Math.max(
      0,
      Math.min(count - 1, Math.abs(raw - nearest) * step <= 1 ? nearest : raw),
    )
    positionMarker(marker.current, progress, count)
    motion.current?.swipe(progress)
    if (list.hasAttribute('data-dragging')) return
    if (target.current !== null) {
      if (Math.abs(list.scrollLeft - target.current) > 1) return
      target.current = null
    }
    update(Math.round(progress))
  }

  return {
    trackRef,
    marker,
    index: Math.max(0, Math.min(index, count - 1)),
    move,
    select,
    onScroll,
  }
}

function positionMarker(
  marker: HTMLElement | null,
  progress: number,
  count: number,
) {
  if (!marker || count < 2) return
  const travel = Math.min(6, count - 1) * 14
  marker.style.transform = `translateX(${(progress / (count - 1)) * travel}px)`
}
