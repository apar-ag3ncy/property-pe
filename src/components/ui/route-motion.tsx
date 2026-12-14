'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect, useRef } from 'react'

const reduced = '(prefers-reduced-motion: reduce)'
const tabs = ['/', '/saved', '/visits']
const ease = 'cubic-bezier(.2,.8,.22,1)'

type Cover = { path: string; src: string; rect: DOMRect; time: number }
let cover: Cover | undefined

// Capture only the link that actually navigated. The same property can also
// be present in another slide, the map, and a comparison sheet.
export function rememberCover(link: HTMLAnchorElement | null) {
  cover = undefined
  if (
    !link ||
    link.hash ||
    link.closest('[data-highlights="true"]') ||
    matchMedia(reduced).matches
  )
    return
  const image = link.querySelector<HTMLImageElement>('img.property-photo')
  if (!image?.naturalWidth) return
  const rect = (
    link.querySelector('.compact-pic') ?? link
  ).getBoundingClientRect()
  if (rect.width && rect.bottom > 0 && rect.top < innerHeight)
    cover = {
      path: link.pathname,
      src: image.currentSrc,
      rect,
      time: performance.now(),
    }
}

type Play = (node: Element, frames: Keyframe[], ms: number) => void

function openGallery(gallery: HTMLElement, from: Cover, play: Play) {
  const to = gallery.getBoundingClientRect()
  const { rect } = from
  if (!to.width || !to.height || to.bottom <= 0 || to.top >= innerHeight)
    return 0
  // Use one uniform scale and crop the surplus instead of stretching the
  // building when a square thumbnail becomes a landscape gallery.
  const scale = Math.max(rect.width / to.width, rect.height / to.height)
  const x = rect.left + rect.width / 2 - to.left - to.width / 2
  const y = rect.top + rect.height / 2 - to.top - to.height / 2
  const insetX = Math.max(0, (to.width - rect.width / scale) / 2)
  const insetY = Math.max(0, (to.height - rect.height / scale) / 2)
  const radius = (rect.width < 160 ? 12 : 22) / scale

  // Keep the already visible cover behind a larger responsive image while
  // it decodes. Never hold navigation or interaction for the image load.
  const image = gallery.querySelector('img')
  if (image && !image.complete && image.currentSrc !== from.src) {
    image.style.background =
      'center / cover url(' + JSON.stringify(from.src) + ')'
    const clear = () => image.style.removeProperty('background')
    image.addEventListener('load', clear, { once: true })
    image.addEventListener('error', clear, { once: true })
  }

  play(
    gallery,
    [
      {
        transform: `translate(${x}px, ${y}px) scale(${scale})`,
        clipPath: `inset(${insetY}px ${insetX}px round ${radius}px)`,
        zIndex: 1,
      },
      { transform: 'none', clipPath: 'inset(0px 0px round 22px)', zIndex: 1 },
    ],
    275,
  )
  gallery
    .querySelectorAll('.gallery-controls, .carousel-position')
    .forEach((node) =>
      play(
        node,
        [{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }],
        260,
      ),
    )
  // In the single-column view the heading travels just under the expanding
  // cover, rather than being obscured by it on the first few frames.
  return innerWidth < 768 && rect.width > to.width * 0.7
    ? Math.max(0, rect.bottom - to.bottom)
    : 0
}

function moveTab(from: string, play: Play) {
  const bar = document.querySelector(
    innerWidth < 768 ? '.bottom-tabs' : '.header-tabs',
  )
  const old = bar?.querySelector(`a[href="${from}"]`)
  const surface = bar?.querySelector('.tab-surface')
  if (!old || !surface) return
  const a = old.getBoundingClientRect()
  const b = surface.getBoundingClientRect()
  if (b.width)
    play(
      surface,
      [
        {
          transform: `translateX(${a.left - b.left + (a.width - b.width) / 2}px) scaleX(${a.width / b.width})`,
        },
        { transform: 'none' },
      ],
      230,
    )
}

// Mounted after the route tree, so Next has committed its DOM and scroll
// position. No exit timer, document snapshot, or second copy of the page.
export function RouteMotion() {
  const path = usePathname()
  const previous = useRef(path)
  useLayoutEffect(() => {
    const from = previous.current
    previous.current = path
    if (from === path) return
    const source = cover
    cover = undefined
    const preference = matchMedia(reduced)
    if (preference.matches || !Element.prototype.animate) return

    const running: Animation[] = []
    const play: Play = (node, frames, duration) => {
      running.push(node.animate(frames, { duration, easing: ease }))
    }
    const enter = (node: Element, x: number, y = 0) =>
      play(
        node,
        [
          { opacity: 0.62, transform: `translate(${x}px, ${y}px)` },
          { opacity: 1, transform: 'none' },
        ],
        205,
      )

    const main = document.querySelector('main')
    if (!main) return
    if (main.matches('.detail-body')) {
      const rates = location.hash === '#rates'
      const gallery = main.querySelector<HTMLElement>('.detail-gallery')
      let offset = 0
      if (
        !rates &&
        gallery &&
        source?.path === path &&
        performance.now() - source.time < 1400
      ) {
        offset = openGallery(gallery, source, play)
      } else if (gallery) enter(gallery, 0, 10)
      // Never transform the entire page, which contains the fixed contact bar.
      main
        .querySelectorAll('.detail-overview, .detail-story, .detail-thumbnails')
        .forEach((node) => {
          if (offset)
            play(
              node,
              [
                { opacity: 0.63, transform: `translateY(${offset}px)` },
                { opacity: 1, transform: 'none' },
              ],
              275,
            )
          else enter(node, rates ? 0 : 12, rates ? 8 : 0)
        })
    } else {
      const betweenTabs = tabs.includes(from) && tabs.includes(path)
      if (betweenTabs) moveTab(from, play)
      const direction = betweenTabs
        ? Math.sign(tabs.indexOf(path) - tabs.indexOf(from))
        : from.startsWith('/p/') || path === '/'
          ? -1
          : 1
      enter(main.querySelector('.bk-auth-main') ?? main, direction * 14)
    }

    const cancel = () => {
      for (const animation of running) animation.cancel()
      running.length = 0
      preference.removeEventListener('change', cancel)
      window.removeEventListener('resize', cancel)
      window.removeEventListener('wheel', cancel)
      window.removeEventListener('pointerdown', cancel, true)
      window.removeEventListener('keydown', cancel)
    }
    preference.addEventListener('change', cancel)
    window.addEventListener('resize', cancel)
    window.addEventListener('wheel', cancel, { passive: true })
    window.addEventListener('pointerdown', cancel, {
      capture: true,
      passive: true,
    })
    window.addEventListener('keydown', cancel)
    void Promise.allSettled(
      running.map((animation) => animation.finished),
    ).then(cancel)
    return cancel
  }, [path])
  return null
}
