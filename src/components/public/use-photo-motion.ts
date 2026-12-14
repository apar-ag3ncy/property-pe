'use client'

import { useEffect, useRef, type RefObject } from 'react'

type PhotoMotion = {
  swipe: (progress: number) => void
  glide: (left: number) => void
  cancel: () => void
}

// Use native travel as the playhead. Never transform the snap targets, links
// or captions. Only the two pictures crossing the viewport need an update.
export function usePhotoMotion(
  track: RefObject<HTMLElement | null>,
  count: number,
) {
  const motion = useRef<PhotoMotion | null>(null)

  useEffect(() => {
    const list = track.current
    if (!list || !count || !('IntersectionObserver' in window)) return
    let disposed = false
    let cleanup: (() => void) | undefined
    void import('gsap')
      .then(({ gsap }) => {
        if (disposed) return
        const media = gsap.matchMedia()
        media.add(
          '(prefers-reduced-motion: no-preference)',
          () => {
            // Snap slots stay mounted. Resolve a photo on first travel because
            // its featured card might not have been loaded when motion started.
            const photos: HTMLImageElement[] = []
            const slides = list.children
            function swipe(progress: number) {
              for (
                let i = Math.floor(progress);
                i <= Math.ceil(progress);
                i++
              ) {
                const slide = slides[i]
                const photo =
                  photos[i] ??
                  (slide instanceof HTMLImageElement
                    ? slide
                    : slide?.querySelector('img'))
                if (!photo) continue
                photos[i] = photo
                const offset = progress - i
                photo.style.setProperty('--pan', String(offset))
                photo.style.setProperty('--depth', String(Math.abs(offset)))
              }
            }

            // Native swipes retain their momentum. Only explicit selections and
            // released mouse drags glide under GSAP's control.
            let tween: gsap.core.Tween | undefined
            const cancel = () => {
              tween?.kill()
              tween = undefined
              delete list.dataset.gliding
            }
            const glide = (left: number) => {
              tween?.kill()
              list.dataset.gliding = ''
              tween = gsap.to(list, {
                scrollLeft: left,
                duration: 0.42,
                ease: list.hasAttribute('data-dragging')
                  ? 'power2.out'
                  : 'power2.inOut',
                onComplete: () => {
                  tween = undefined
                  delete list.dataset.gliding
                },
              })
            }
            motion.current = { swipe, glide, cancel }

            // Enlarged photos belong to a dialog. Never move them with the page.
            const floating = !list.classList.contains('lightbox-track')
            const lift =
              floating &&
              gsap.fromTo(
                list,
                { '--lift': 0 },
                {
                  '--lift': 1,
                  paused: true,
                  ease: 'sine.out',
                },
              )
            const paint = () => {
              if (!lift) return
              const { top, height } = list.getBoundingClientRect()
              const start = innerHeight * 0.4
              if (height)
                lift.progress(
                  gsap.utils.clamp(0, 1, (start - top) / (height + start)),
                )
            }
            const visibility = new IntersectionObserver(([entry]) => {
              if (entry.isIntersecting) {
                paint()
                window.addEventListener('scroll', paint, { passive: true })
                window.addEventListener('resize', paint)
              } else {
                window.removeEventListener('scroll', paint)
                window.removeEventListener('resize', paint)
              }
            })
            if (floating) visibility.observe(list)
            return () => {
              visibility.disconnect()
              window.removeEventListener('scroll', paint)
              window.removeEventListener('resize', paint)
              cancel()
              motion.current = null
              for (const photo of photos) {
                if (!(photo instanceof HTMLElement)) continue
                photo.style.removeProperty('--pan')
                photo.style.removeProperty('--depth')
              }
            }
          },
          list,
        )
        cleanup = () => media.revert()
      })
      .catch(() => {})
    return () => {
      disposed = true
      cleanup?.()
    }
  }, [track, count])
  return motion
}
