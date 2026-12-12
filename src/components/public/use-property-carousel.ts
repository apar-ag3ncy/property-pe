'use client'

import { useEffect, useRef, useState, type UIEvent } from 'react'

function alignSlide(
  list: HTMLElement,
  index: number,
  behavior: ScrollBehavior,
) {
  const first = list.firstElementChild as HTMLElement | null
  const slide = list.children[index] as HTMLElement | undefined
  if (first && slide) {
    list.scrollTo({ left: slide.offsetLeft - first.offsetLeft, behavior })
  }
}

export function usePropertyCarousel(count: number) {
  const trackRef = useRef<HTMLDivElement>(null)
  const position = useRef({ width: 0, step: 0, index: 0 })
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const list = trackRef.current
    if (!list) return
    const measure = () => {
      const first = list.children[0] as HTMLElement | undefined
      const second = list.children[1] as HTMLElement | undefined
      position.current.step =
        first && second ? second.offsetLeft - first.offsetLeft : 0
      position.current.width = list.clientWidth
    }
    measure()
    const restoreSelection = () => {
      measure()
      alignSlide(list, Math.min(position.current.index, count - 1), 'instant')
    }
    const observer = new ResizeObserver(() => {
      if (list.clientWidth !== position.current.width) restoreSelection()
    })
    observer.observe(list)
    window.addEventListener('resize', restoreSelection)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', restoreSelection)
    }
  }, [count])

  function move(to: number, behavior: ScrollBehavior = 'instant') {
    const list = trackRef.current
    if (!list || to < 0 || to >= count) return
    if (behavior === 'instant') {
      position.current.index = to
      setIndex(to)
    }
    alignSlide(list, to, behavior)
  }

  function onScroll(event: UIEvent<HTMLDivElement>) {
    const list = event.currentTarget
    // The resize observer restores the selected slide after the layout changes.
    if (list.clientWidth !== position.current.width || count < 2) return
    const step = position.current.step
    if (step <= 0) return
    const next = Math.max(
      0,
      Math.min(count - 1, Math.round(list.scrollLeft / step)),
    )
    if (position.current.index === next) return
    position.current.index = next
    setIndex(next)
  }

  return {
    trackRef,
    index: Math.max(0, Math.min(index, count - 1)),
    move,
    onScroll,
  }
}
