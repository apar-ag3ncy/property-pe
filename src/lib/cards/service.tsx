import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import qrcode from 'qrcode-generator'
import { z } from 'zod'
import { propertyRatesPath } from '@/lib/presentation'
import { siteOrigin } from '@/lib/site'
import { getAgency, getCardProperty, readMedia } from '@/lib/server/data'
import type { Property } from '@/lib/server/types'
import { AppError } from '@/lib/server/validation'
import { CardLayout, dimensions } from './layout'

const cardQuery = z
  .object({
    format: z.enum(['landscape', 'portrait', 'square']).optional(),
    social: z.literal('1').optional(),
    theme: z.enum(['signature', 'editorial', 'classic']).optional(),
    v: z.string().max(120).optional(),
  })
  .strict()
const publicDir = path.join(process.cwd(), 'public')
function getBrandFile(name: string) {
  return readFile(path.join(publicDir, 'brand', name))
}
function pngData(bytes: Buffer) {
  return 'data:image/png;base64,' + bytes.toString('base64')
}
let brandFiles: ReturnType<typeof loadBrand> | undefined
async function loadBrand() {
  const [regular, bold, black, white] = await Promise.all(
    ['din-regular.woff', 'din-bold.woff', 'logo.png', 'logo-white.png'].map(
      getBrandFile,
    ),
  )
  return { regular, bold, blackLogo: pngData(black), whiteLogo: pngData(white) }
}
async function photoData(property: Property) {
  if (!property.coverUrl) return null
  let bytes: Uint8Array | undefined
  const sample = property.coverUrl.match(
    /^\/homes\/([\w-]+\.(?:jpe?g|png|webp))$/i,
  )
  if (sample) bytes = await readFile(path.join(publicDir, 'homes', sample[1]))
  else {
    const cover = property.media.find(
      (item) =>
        item.kind === 'image' &&
        (item.id === property.coverMediaId || item.url === property.coverUrl),
    )
    if (cover) {
      const result = await readMedia(cover.id)
      if (result?.contentType.startsWith('image/')) bytes = result.bytes
    }
  }
  if (!bytes) return null
  const image = await sharp(bytes, { limitInputPixels: 50000000 })
    .rotate()
    .resize({
      width: 1400,
      height: 1500,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .jpeg({ quality: 83 })
    .toBuffer()
  return 'data:image/jpeg;base64,' + image.toString('base64')
}
async function registrationData(property: Property) {
  const qr = property.media.find((item) => item.kind === 'rera-qr')
  if (!qr) return null
  const media = await readMedia(qr.id)
  if (!media || !media.contentType.startsWith('image/'))
    throw new AppError(503, 'The uploaded registration QR is unavailable.')
  // Use the broker's image as provided. Contain, rather than crop, the supplied
  // artwork and add a white margin beyond its own quiet zone.
  const square = await sharp(media.bytes, { limitInputPixels: 36000000 })
    .rotate()
    .flatten({ background: '#fff' })
    .greyscale()
    .resize(320, 320, { fit: 'contain', background: '#fff', kernel: 'nearest' })
    .extend({ top: 64, right: 64, bottom: 64, left: 64, background: '#fff' })
    .png()
    .toBuffer()
  return pngData(square)
}
async function ratesCode(target: string) {
  const code = qrcode(0, 'M')
  code.addData(target)
  code.make()
  // Integer module size and a four-module quiet zone keep the source crisp.
  return pngData(
    await sharp(Buffer.from(code.createSvgTag(6, 24)))
      .png()
      .toBuffer(),
  )
}
function failure(message: string, status: number) {
  return Response.json(
    { error: message },
    { status, headers: { 'Cache-Control': 'private, no-store' } },
  )
}
const publishedCache = new Map<string, ArrayBuffer>()
const rendering = new Map<string, Promise<ArrayBuffer>>()

async function socialJpeg(png: ArrayBuffer): Promise<ArrayBuffer> {
  const source = Buffer.from(png)
  for (const quality of [82, 65, 45, 30]) {
    const jpeg = await sharp(source).jpeg({ quality, mozjpeg: true }).toBuffer()
    if (jpeg.length <= 500_000) return new Uint8Array(jpeg).buffer
  }
  throw new Error('Unable to fit the social card within its size limit.')
}

export async function serveCard(
  request: Request,
  slug: string,
  download = false,
) {
  const search = new URL(request.url).searchParams
  const query = cardQuery.safeParse(Object.fromEntries(search))
  if (!query.success) return failure('Invalid card options.', 400)
  const social = query.data.social === '1'
  if (
    social &&
    (download || (query.data.format && query.data.format !== 'landscape'))
  )
    return failure('Social previews use the landscape card.', 400)
  if (!/^[a-z0-9][a-z0-9-]{0,219}$/.test(slug))
    return failure('Property unavailable.', 404)
  try {
    const property = await getCardProperty(slug)
    if (!property) return failure('Property unavailable.', 404)
    const agency = await getAgency(property.agencyId)
    const format = query.data.format || (download ? 'portrait' : 'landscape')
    const theme = query.data.theme || property.cardTheme
    const ratesTarget = siteOrigin() + propertyRatesPath(property.slug)
    const key = createHash('sha256')
      .update(
        JSON.stringify([
          property.id,
          property.cardVersion,
          property.viewCount,
          ratesTarget,
          agency?.updatedAt,
          theme,
          format,
          social ? 'social-jpeg-1' : 'png',
        ]),
      )
      .digest('hex')
    const publicCard = property.publicationStatus === 'published'
    const tag = '"' + key + '"'
    const headers = new Headers({
      'Content-Type': social ? 'image/jpeg' : 'image/png',
      'Cache-Control': publicCard
        ? 'public, no-cache, must-revalidate'
        : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition':
        (download ? 'attachment' : 'inline') +
        '; filename="' +
        slug +
        '-' +
        format +
        (social ? '-social.jpg"' : '.png"'),
    })
    if (publicCard) {
      headers.set('ETag', tag)
      if (
        request.headers
          .get('if-none-match')
          ?.split(',')
          .some((value) => value.trim() === tag)
      )
        return new Response(null, { status: 304, headers })
    }
    async function render() {
      const [brand, cover, registrationQr, ratesQr] = await Promise.all([
        (brandFiles ??= loadBrand()),
        photoData(property!),
        registrationData(property!),
        ratesCode(ratesTarget),
      ])
      const result = new ImageResponse(
        <CardLayout
          property={property!}
          agency={agency}
          format={format}
          theme={theme}
          cover={cover}
          registrationQr={registrationQr}
          ratesQr={ratesQr}
          blackLogo={brand.blackLogo}
          whiteLogo={brand.whiteLogo}
        />,
        {
          ...dimensions[format],
          fonts: [
            { name: 'Property DIN', data: brand.regular, weight: 400 },
            { name: 'Property DIN', data: brand.bold, weight: 700 },
          ],
        },
      )
      const png = await result.arrayBuffer()
      return social ? socialJpeg(png) : png
    }
    if (!publicCard) {
      const image = await render()
      headers.set('Content-Length', String(image.byteLength))
      return new Response(image, { headers })
    }
    let image = publishedCache.get(key)
    if (!image) {
      let job = rendering.get(key)
      if (!job) {
        job = render()
          .then((bytes) => {
            if (publishedCache.size >= 18)
              publishedCache.delete(publishedCache.keys().next().value!)
            publishedCache.set(key, bytes)
            return bytes
          })
          .finally(() => rendering.delete(key))
        rendering.set(key, job)
      }
      image = await job
    }
    headers.set('Content-Length', String(image.byteLength))
    return new Response(image, { headers })
  } catch (error) {
    if (error instanceof AppError) return failure(error.message, error.status)
    console.error(
      'Property card render failed',
      error instanceof Error ? error.message : 'Unknown error',
    )
    return failure('The card could not be prepared. Please try again.', 500)
  }
}
