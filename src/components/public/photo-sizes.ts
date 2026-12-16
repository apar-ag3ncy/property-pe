import type { ImageLoaderProps } from 'next/image'

// Keep these requests on the listing-aware route. A shared image optimizer
// could otherwise serve a previously cached photo after it was unpublished.
function publicPhoto(src: string) {
  return /^\/api\/media\/[\da-f-]{36}\?listing=[\da-f-]{36}$/i.test(src)
}

function previewLoader({ src, width }: ImageLoaderProps) {
  return src + '&w=' + width
}

export function photoProps(src: string) {
  if (publicPhoto(src)) return { loader: previewLoader }
  return { unoptimized: src.startsWith('/api/') }
}

export function pinPhoto(src: string) {
  return publicPhoto(src) ? previewLoader({ src, width: 96 }) : src
}

// Keep the same image candidate when a featured card opens in the gallery.
export const coverSizes =
  '(max-width: 480px) 90vw, (max-width: 767px) 432px, (max-width: 1319px) 54vw, 720px'

// Results use the full phone column, two columns on tablets and three above.
export const resultSizes =
  '(min-width: 1320px) 390px, (min-width: 1024px) 30vw, (min-width: 768px) 44vw, (min-width: 480px) 432px, 90vw'
