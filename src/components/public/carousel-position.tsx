import type { RefObject } from 'react'

export function CarouselPosition({
  count,
  marker,
}: {
  count: number
  marker: RefObject<HTMLSpanElement | null>
}) {
  if (count < 2) return null
  return (
    <div
      aria-hidden="true"
      className="carousel-position"
      data-continuous={count > 7}
      style={{ width: Math.min(7, count) * 14 }}
    >
      <span ref={marker} />
    </div>
  )
}
