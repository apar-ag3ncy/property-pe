import 'server-only'
import { randomUUID } from 'node:crypto'
import { readFile, mkdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { unstable_cache } from 'next/cache'
import { connection } from 'next/server'
import type { PreviewWidth } from '@/lib/photo-preview'
import { defaultLoanTerms } from '@/lib/presentation'
import { catalogScope, catalogTag } from './catalog-cache'
import {
  list,
  linked,
  one,
  insert,
  update,
  remove,
  cloud,
  localDir,
  type Row,
} from './store'
import { getSession } from './auth'
import { summarisePortfolio } from './overview'
import { AppError, isDemo, isPublicPreview, mediaKind, now } from './validation'
import type {
  Agency,
  Media,
  MediaKind,
  Property,
  Session,
  Theme,
} from './types'
export { getSession } from './auth'
export const PUBLIC = 'published'
const text = (v: unknown) => (typeof v === 'string' ? v : '')
// Keep retired file types in storage without serving them or counting them as uploads.
function supportedMedia(row: Row) {
  return mediaKind.options.some((kind) => row.kind === kind)
}
function mediaView(r: Row, published = false): Media {
  const file = text(r.storagePath)
  const hint = published && r.kind === 'image' ? '?listing=' + r.propertyId : ''
  return {
    id: r.id,
    kind: r.kind as MediaKind,
    url: file.startsWith('/homes/') ? file : '/api/media/' + r.id + hint,
    alt: text(r.alt),
    name: text(r.name),
    displayOrder: 0,
    isCover: false,
  }
}
const blanks = {
  title: '',
  propertyType: 'apartment',
  listingType: 'sale',
  configuration: '',
  shortDescription: '',
  description: '',
  price: null,
  priceDisplayType: 'amount',
  annualInterestPercent: defaultLoanTerms.annualInterestPercent,
  maintenanceCharges: null,
  parkingCharges: null,
  additionalCharges: null,
  negotiable: false,
  carpetArea: null,
  builtUpArea: null,
  superBuiltUpArea: null,
  floorNumber: null,
  totalFloors: null,
  bedrooms: null,
  bathrooms: null,
  balconies: null,
  parking: '',
  facing: '',
  furnishingStatus: '',
  propertyAge: null,
  constructionStatus: '',
  availabilityStatus: 'available',
  possessionDate: '',
  address: '',
  locality: '',
  city: '',
  state: '',
  postalCode: '',
  latitude: null,
  longitude: null,
  mapsUrl: '',
  landmarks: '',
  reraStatus: '',
  reraNumber: '',
  reraVerificationUrl: '',
  developerId: null,
  projectId: null,
  developerName: '',
  projectName: '',
  developerDescription: '',
  amenities: [] as string[],
  videoUrl: '',
  mediaOrder: [] as string[],
  coverMediaId: null,
  publishedAt: null,
}
const publicKeys = Object.keys(blanks)
function projectListing(
  row: Row,
  rawMedia: Row[],
  project: Row | null,
  developer: Row | null,
  agency: Row | null,
  viewCount: number,
): Property {
  const authorizedProject = project?.agencyId === row.agencyId ? project : null
  const authorizedDeveloper =
    developer?.agencyId === row.agencyId ? developer : null
  const values: Record<string, unknown> = { ...blanks }
  for (const key of publicKeys)
    if (row[key] !== undefined && row[key] !== null) values[key] = row[key]
  for (const key of [
    'address',
    'locality',
    'city',
    'state',
    'latitude',
    'longitude',
    'constructionStatus',
    'possessionDate',
    'reraStatus',
    'reraNumber',
    'reraVerificationUrl',
  ])
    if (values[key] === '' || values[key] === null)
      values[key] = authorizedProject?.[key] ?? values[key]
  if (!values.reraStatus) values.reraStatus = 'unverified'
  values.projectName = values.projectName || authorizedProject?.name || ''
  values.developerName = values.developerName || authorizedDeveloper?.name || ''
  values.developerDescription =
    values.developerDescription || authorizedDeveloper?.description || ''
  const order = Array.isArray(row.mediaOrder) ? row.mediaOrder.map(String) : []
  const media = rawMedia
    .filter(
      (m) =>
        m.agencyId === row.agencyId && m.propertyId === row.id && supportedMedia(m),
    )
    .sort((a, b) => {
      const ai = order.indexOf(a.id),
        bi = order.indexOf(b.id)
      return (
        (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi) ||
        text(a.createdAt).localeCompare(text(b.createdAt))
      )
    })
    .map((file) => mediaView(file, row.publicationStatus === PUBLIC))
  const cover =
    media.find((m) => m.id === row.coverMediaId && m.kind === 'image') ||
    media.find((m) => m.kind === 'image')
  media.forEach((m, i) => {
    m.displayOrder = i
    m.isCover = m.id === cover?.id
  })
  const photos = media.filter((m) => m.kind === 'image').map((m) => m.url)
  if (cover)
    photos.splice(
      0,
      photos.length,
      cover.url,
      ...photos.filter((url) => url !== cover.url),
    )
  const stamp =
    [
      row.cardVersion,
      agency?.updatedAt,
      authorizedProject?.updatedAt,
      authorizedDeveloper?.updatedAt,
    ]
      .map(text)
      .sort()
      .pop() || text(row.updatedAt)
  return {
    ...values,
    id: row.id,
    agencyId: text(row.agencyId),
    slug: text(row.slug),
    referenceNumber: text(row.referenceNumber),
    viewCount,
    media,
    mediaOrder: order.filter((id) => media.some((item) => item.id === id)),
    images: photos,
    coverUrl: cover?.url || '',
    coverMediaId: cover?.id || null,
    cardTheme: row.cardTheme as Theme,
    cardVersion: stamp,
    publicationStatus: row.publicationStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  } as Property
}

async function loadListings(
  rows: Row[],
  owner?: Session,
  purpose: 'listing' | 'traffic' | 'overview' = 'listing',
) {
  const ids = (key: string) => rows.map((row) => text(row[key])).filter(Boolean)
  const projectRows = linked('projects', 'id', ids('projectId'))
  const [media, projects, agencies, counts, developers] = await Promise.all([
    linked('property_media', 'propertyId', ids('id')),
    projectRows,
    purpose === 'traffic' ? [] : linked('agencies', 'id', ids('agencyId')),
    purpose === 'listing'
      ? linked('pp_property_view_counts', 'id', ids('id'))
      : [],
    purpose === 'traffic'
      ? []
      : projectRows.then((projects) =>
          linked('developers', 'id', [
            ...ids('developerId'),
            ...projects.map((p) => text(p.developerId)).filter(Boolean),
          ]),
        ),
  ])
  const index = (all: Row[]) => new Map(all.map((row) => [row.id, row]))
  const projectMap = index(projects),
    agencyMap = index(agencies),
    companyMap = index(developers),
    viewCounts = new Map(counts.map((r) => [r.id, Number(r.viewCount)]))
  const byListing = new Map<string, Row[]>()
  media.forEach((m) => {
    const key = text(m.propertyId),
      bucket = byListing.get(key) || []
    bucket.push(m)
    byListing.set(key, bucket)
  })
  return rows.map((row) => {
    const project = projectMap.get(text(row.projectId)) || null
    const agency = agencyMap.get(text(row.agencyId)) || null
    const files = byListing.get(row.id) || []
    const property = projectListing(
      row,
      files,
      project,
      companyMap.get(text(row.developerId || project?.developerId)) || null,
      agency,
      viewCounts.get(row.id) ?? 0,
    )
    // Keep private dates outside publicKeys, including for public pages
    // viewed by a signed-in agent. Only workspace reads pass an owner.
    if (owner && owner.agencyId === row.agencyId)
      property.leaseEndDate = text(row.leaseEndDate) || null
    return { property, files, agency }
  })
}
async function hydrateMany(rows: Row[], owner?: Session): Promise<Property[]> {
  return (await loadListings(rows, owner)).map(({ property }) => property)
}
async function hydrate(row: Row, owner?: Session) {
  return (await hydrateMany([row], owner))[0]
}
function publicView(p: Property): Property {
  return p.priceDisplayType === 'on-request' ? { ...p, price: null } : p
}
async function publishedCatalog() {
  const rows = await list('properties', { publicationStatus: PUBLIC })
  rows.sort((a, b) => text(b.publishedAt).localeCompare(text(a.publishedAt)))
  return (await loadListings(rows)).map(({ property, agency }) => ({
    property: publicView(property),
    agency: agencyView(agency),
  }))
}

// One public projection serves Explore, Saved and detail pages. Do not cache
// raw rows, storage paths, per-user responses or the HTML for these pages.
export async function browseCatalog() {
  await connection()
  const scope = catalogScope()
  if (!scope) return publishedCatalog()
  return unstable_cache(publishedCatalog, [catalogTag, scope, 'v2'], {
    tags: [catalogTag],
    revalidate: 30,
  })()
}
export async function getPublishedProperties() {
  return (await publishedCatalog()).map(({ property }) => property)
}
export async function getPublishedProperty(slug: string) {
  const row = await one('properties', { slug, publicationStatus: PUBLIC })
  return row ? publicView(await hydrate(row)) : null
}
export async function getCardProperty(slug: string) {
  let row = await one('properties', { slug, publicationStatus: PUBLIC })
  if (!row) {
    const session = await getSession()
    if (!session) return null
    row = await one('properties', { slug, agencyId: session.agencyId })
    if (!row) return null
  }
  // Never pass storage paths to the client. Read the authorized cover lazily
  // so cache hits and conditional requests need no storage download.
  const [{ property, files, agency }] = await loadListings([row])
  const cover = files.find(
    (file) =>
      file.id === property.coverMediaId &&
      file.kind === 'image' &&
      file.agencyId === property.agencyId &&
      file.propertyId === property.id,
  )
  return {
    property: publicView(property),
    agency: agencyView(agency),
    readCover: () => (cover ? readMediaFile(cover) : null),
  }
}
function agencyView(row?: Row | null): Agency | null {
  if (!row) return null
  return {
    id: row.id,
    name: text(row.name),
    email: text(row.email),
    phone: text(row.phone),
    whatsappNumber: text(row.whatsappNumber),
    agentReraNumber: text(row.agentReraNumber),
    defaultCardTheme: row.defaultCardTheme as Theme,
    updatedAt: text(row.updatedAt),
  }
}
export async function getAgency(id: string): Promise<Agency | null> {
  const [row] = await linked('agencies', 'id', [id])
  return agencyView(row)
}
export async function getOwned(id: string, session: Session) {
  const row = await one('properties', { id, agencyId: session.agencyId })
  if (!row) throw new AppError(404, 'Property not found.')
  return row
}
export async function readOwned(id: string, s: Session) {
  return hydrate(await getOwned(id, s), s)
}
export async function ownProperties(s: Session) {
  return hydrateMany(
    (await list('properties', { agencyId: s.agencyId })).sort((a, b) =>
      text(b.updatedAt).localeCompare(text(a.updatedAt)),
    ),
    s,
  )
}
export async function publishedListingsForAnalytics(s: Session) {
  const rows = await list('properties', {
    agencyId: s.agencyId,
    publicationStatus: PUBLIC,
  })
  // Rankings need the authorized cover and location, never contact details
  // or the separate all-time view totals.
  return (await loadListings(rows, undefined, 'traffic')).map(
    ({ property }) => property,
  )
}
async function validateRefs(
  p: Record<string, unknown>,
  s: Session,
  id?: string,
) {
  for (const [key, table] of [
    ['projectId', 'projects'],
    ['developerId', 'developers'],
  ] as const)
    if (
      p[key] &&
      !(await one(table, { id: String(p[key]), agencyId: s.agencyId }))
    )
      throw new AppError(400, 'Choose a record from your agency.')
  if (p.coverMediaId || p.mediaOrder) {
    const media = id
      ? (
          await list('property_media', { agencyId: s.agencyId, propertyId: id })
        ).filter(supportedMedia)
      : []
    if (
      p.coverMediaId &&
      !media.some((r) => r.id === p.coverMediaId && r.kind === 'image')
    )
      throw new AppError(400, 'Choose one of this property’s photographs.')
    if (
      Array.isArray(p.mediaOrder) &&
      (new Set(p.mediaOrder).size !== p.mediaOrder.length ||
        p.mediaOrder.some((k) => !media.some((r) => r.id === k)))
    )
      throw new AppError(400, 'Invalid photo order.')
  }
}
// Validate the effective state because a PATCH can change just one field.
function availabilityPatch(
  p: Record<string, unknown>,
  current: Record<string, unknown>,
) {
  const type = p.listingType ?? current.listingType
  const status = p.availabilityStatus ?? current.availabilityStatus
  if (status === 'sold' && type !== 'sale')
    throw new AppError(422, 'Only a sale listing can be marked sold.')
  if (status === 'rented' && type !== 'rent')
    throw new AppError(422, 'Only a rental listing can be marked rented.')
  if (status !== 'rented') {
    if (p.leaseEndDate != null)
      throw new AppError(
        422,
        'Mark the property rented before adding a lease end date.',
      )
    if (current.availabilityStatus === 'rented')
      return { ...p, leaseEndDate: null }
  }
  return p
}
export async function createProperty(p: Record<string, unknown>, s: Session) {
  if (!p.title) throw new AppError(400, 'Enter a property name.')
  p = availabilityPatch(p, blanks)
  await validateRefs(p, s)
  const id = randomUUID(),
    code = id.replaceAll('-', '').slice(0, 12),
    nowAt = now(),
    agency = await getAgency(s.agencyId)
  const title =
    text(p.title)
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 70) || 'property'
  const row = await insert('properties', {
    ...blanks,
    cardTheme: agency?.defaultCardTheme || 'signature',
    ...p,
    id,
    agencyId: s.agencyId,
    createdBy: s.userId,
    slug: title + '-' + code,
    referenceNumber: 'PP-' + code.toUpperCase(),
    createdAt: nowAt,
    updatedAt: nowAt,
    cardVersion: nowAt,
    publicationStatus: 'draft',
  })
  return hydrate(row, s)
}
export async function editProperty(
  id: string,
  p: Record<string, unknown>,
  s: Session,
) {
  // A style-only patch cannot alter publication requirements. The scoped
  // update checks ownership and returns the row needed for the response.
  if (p.cardTheme && Object.keys(p).length === 1)
    return writeProperty(id, p, s)
  const existing = await getOwned(id, s)
  const tracking =
    'listingType' in p || 'availabilityStatus' in p || 'leaseEndDate' in p
  if (tracking) {
    p = availabilityPatch(p, existing)
    // A quick status change cannot affect the publication requirements.
    if (
      Object.keys(p).every(
        (key) => key === 'availabilityStatus' || key === 'leaseEndDate',
      )
    )
      return writeProperty(id, p, s, existing)
  }
  await validateRefs(p, s, id)
  if ((p.publicationStatus ?? existing.publicationStatus) === 'published') {
    const effective = await hydrate({ ...existing, ...p })
    if (
      !effective.title ||
      (!effective.city && !effective.locality) ||
      !effective.coverUrl
    )
      throw new AppError(
        422,
        'Published properties need a name, a location and a cover photograph.',
      )
  }
  return writeProperty(id, p, s, tracking ? existing : undefined)
}
async function writeProperty(
  id: string,
  p: Record<string, unknown>,
  s: Session,
  previous?: Row,
) {
  const t = now()
  // Postgres has a check constraint. Guard the equivalent SQLite JSON
  // update against a simultaneous listing type or availability change.
  const filter: Record<string, string> = { id, agencyId: s.agencyId }
  if (previous && isDemo()) {
    filter.listingType = text(previous.listingType)
    filter.availabilityStatus = text(previous.availabilityStatus)
  }
  const dateOnly = 'leaseEndDate' in p && Object.keys(p).length === 1
  const rows = await update('properties', filter, {
    ...p,
    updatedAt: t,
    ...(dateOnly ? {} : { cardVersion: t }),
  })
  if (!rows[0] && previous)
    throw new AppError(409, 'This listing changed. Refresh and try again.')
  if (!rows[0]) throw new AppError(404, 'Property not found.')
  return hydrate(rows[0], s)
}
export async function setPublication(id: string, status: string, s: Session) {
  const row = await getOwned(id, s)
  return editProperty(
    id,
    {
      publicationStatus: status,
      publishedAt: status === 'published' ? row.publishedAt || now() : null,
    },
    s,
  )
}
const bucket = 'property-media'
async function eraseObject(key: string) {
  if (key.startsWith('/homes/')) return
  if (isDemo()) {
    await unlink(path.join(localDir(), 'media', key)).catch(
      (e: NodeJS.ErrnoException) => {
        if (e.code !== 'ENOENT') throw e
      },
    )
    return
  }
  const { error } = await cloud().storage.from(bucket).remove([key])
  if (error) throw new AppError(503, 'Unable to remove the stored file.')
}
export async function uploadMedia(
  propertyId: string,
  file: File,
  kind: MediaKind,
  s: Session,
) {
  await getOwned(propertyId, s)
  if (file.size < 1 || file.size > 4 * 1024 * 1024)
    throw new AppError(413, 'Choose a file under 4 MB.')
  const records = await list('property_media', {
    propertyId,
    agencyId: s.agencyId,
  })
  if (records.filter(supportedMedia).length >= 60)
    throw new AppError(400, 'This property already has 60 files.')
  let bytes = Buffer.from(await file.arrayBuffer()),
    ext = 'jpg',
    contentType = 'image/jpeg'
  if (bytes.subarray(0, 5).toString() === '%PDF-') {
    if (kind === 'image')
      throw new AppError(400, 'Choose a JPEG, PNG or WebP image.')
    ext = 'pdf'
    contentType = 'application/pdf'
  } else {
    if (kind === 'brochure') throw new AppError(400, 'Choose a PDF brochure.')
    const sharp = (await import('sharp')).default
    try {
      const image = sharp(bytes, {
        failOn: 'error',
        limitInputPixels: 36000000,
      })
      const info = await image.metadata()
      if (!info.format || !['jpeg', 'png', 'webp'].includes(info.format))
        throw new Error()
      const raster = image
        .rotate()
        .resize({
          width: 2200,
          height: 2200,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .flatten({ background: '#fff' })
      bytes = Buffer.from(
        await raster.jpeg({ quality: 87, mozjpeg: true }).toBuffer(),
      )
      if (bytes.length > 4 * 1024 * 1024)
        throw new Error('Encoded image is too large')
    } catch {
      throw new AppError(
        400,
        'Choose a valid JPEG, PNG or WebP image under 36 megapixels.',
      )
    }
  }
  const id = randomUUID(),
    folder =
      kind === 'image'
        ? 'images'
        : kind === 'floor-plan'
          ? 'floor-plans'
          : 'documents'
  const key = [s.agencyId, propertyId, folder, id + '.' + ext].join('/')
  if (isDemo()) {
    const full = path.join(localDir(), 'media', key)
    await mkdir(path.dirname(full), { recursive: true, mode: 0o700 })
    await writeFile(full, bytes, { flag: 'wx', mode: 0o600 })
  } else {
    const { error } = await cloud()
      .storage.from(bucket)
      .upload(key, bytes, { contentType, upsert: false })
    if (error) throw new AppError(503, 'The file could not be uploaded.')
  }
  const name =
    file.name.replace(/[\x00-\x1f/\\]/g, ' ').slice(0, 200) || 'Property file'
  let record: Row
  try {
    record = await insert('property_media', {
      id,
      agencyId: s.agencyId,
      propertyId,
      storagePath: key,
      kind,
      name,
      alt: name,
      contentType,
      createdAt: now(),
    })
  } catch (error) {
    await eraseObject(key)
    throw error
  }
  await editProperty(propertyId, {}, s)
  return mediaView(record)
}
export async function deleteMedia(id: string, s: Session) {
  const row = await one('property_media', { id, agencyId: s.agencyId })
  if (!row || !supportedMedia(row)) throw new AppError(404, 'File not found.')
  const propertyId = String(row.propertyId),
    p = await getOwned(propertyId, s)
  if (
    p.publicationStatus === 'published' &&
    row.kind === 'image' &&
    (await list('property_media', {
      propertyId, agencyId: s.agencyId, kind: 'image',
    })).length <= 1
  )
    throw new AppError(
      409,
      'Add a replacement photo or unpublish the property first.',
    )
  await remove('property_media', { id, agencyId: s.agencyId })
  await eraseObject(text(row.storagePath))
  await editProperty(propertyId, {}, s)
}
const previewVersion = 'webp-v1'

async function readPreview(photo: Row, width: PreviewWidth) {
  async function render() {
    const [file, { default: sharp }] = await Promise.all([
      readMediaFile(photo),
      import('sharp'),
    ])
    // A temporary storage failure must not become a cached missing photo.
    if (!file) throw new AppError(404, 'File not found.')
    const bytes = await sharp(file.bytes, { limitInputPixels: 36000000 })
      .rotate()
      .resize({ width: Number(width), withoutEnlargement: true })
      .webp({ quality: 76, effort: 2 })
      .toBuffer()
    return bytes.toString('base64')
  }

  // Only the derived pixels are shared, never the permission check. The
  // Next data cache serializes values as JSON, so store a compact string.
  const scope = catalogScope()
  const encoded = scope
    ? await unstable_cache(render, [
        previewVersion, scope, text(photo.agencyId), text(photo.propertyId),
        photo.id, width,
      ], { revalidate: 86400 })()
    : await render()
  return {
    bytes: Buffer.from(encoded, 'base64'),
    contentType: 'image/webp',
    name: photo.id + '.webp',
  }
}

export async function resolveMedia(
  id: string,
  listing: string | null,
  width: PreviewWidth | null = null,
) {
  if (listing) {
    // The hint lets us check publication and the file in parallel. Neither
    // the URL nor the cached catalogue is proof that the photo is public.
    const [photo, property] = await Promise.all([
      one('property_media', { id, propertyId: listing, kind: 'image' }),
      one('properties', { id: listing, publicationStatus: PUBLIC }),
    ])
    if (
      !photo ||
      !property ||
      photo.propertyId !== property.id ||
      photo.agencyId !== property.agencyId
    )
      return null
    // Uploads get a new UUID and cannot overwrite an existing object.
    if (width)
      return {
        etag: '"' + previewVersion + '-' + id + '-' + width + '"',
        read: () => readPreview(photo, width),
      }
    return { etag: '"photo-' + id + '"', read: () => readMediaFile(photo) }
  }
  const row = await one('property_media', { id })
  if (!row || !supportedMedia(row)) return null
  const p = await one('properties', {
    id: String(row.propertyId),
    agencyId: String(row.agencyId),
  })
  if (
    !p ||
    (p.publicationStatus !== 'published' &&
      (await getSession())?.agencyId !== p.agencyId)
  )
    return null
  return { etag: null, read: () => readMediaFile(row) }
}
async function readMediaFile(row: Row) {
  const key = String(row.storagePath),
    contentType = text(row.contentType),
    name = text(row.name)
  if (isDemo() || isPublicPreview()) {
    const sample = /^\/homes\/[\w-]+\.jpg$/.test(key)
    if (isPublicPreview() && !sample) return null
    const file = sample
      ? path.join(process.cwd(), 'public', key.slice(1))
      : path.join(localDir(), 'media', key)
    try {
      return { bytes: await readFile(file), contentType, name }
    } catch {
      return null
    }
  }
  const { data, error } = await cloud().storage.from(bucket).download(key)
  if (error || !data) return null
  return { bytes: new Uint8Array(await data.arrayBuffer()), contentType, name }
}
export async function saveCatalog(
  table: 'projects' | 'developers',
  id: string | undefined,
  p: Record<string, unknown>,
  s: Session,
) {
  if (id && !(await one(table, { id, agencyId: s.agencyId })))
    throw new AppError(404, 'Record not found.')
  if (!id && !p.name) throw new AppError(400, 'Enter a name.')
  await validateRefs(p, s)
  const t = now()
  if (id)
    return (
      await update(table, { id, agencyId: s.agencyId }, { ...p, updatedAt: t })
    )[0]
  return insert(table, {
    ...p,
    id: randomUUID(),
    agencyId: s.agencyId,
    createdAt: t,
    updatedAt: t,
  })
}
export async function deleteCatalog(
  table: 'projects' | 'developers',
  id: string,
  s: Session,
) {
  if (!(await one(table, { id, agencyId: s.agencyId })))
    throw new AppError(404, 'Record not found.')
  const ref = table === 'projects' ? 'projectId' : 'developerId'
  if (
    (await one('properties', { agencyId: s.agencyId, [ref]: id })) ||
    (table === 'developers' &&
      (await one('projects', { agencyId: s.agencyId, developerId: id })))
  )
    throw new AppError(
      409,
      'Remove the link from associated projects and properties first.',
    )
  await remove(table, { id, agencyId: s.agencyId })
}
export async function leadList(table: 'enquiries' | 'site_visits', s: Session) {
  const [rows, props] = await Promise.all([
    list(table, { agencyId: s.agencyId }),
    list('properties', { agencyId: s.agencyId }),
  ])
  const names = new Map(props.map((p) => [p.id, p.title]))
  return rows
    .sort((a, b) => text(b.createdAt).localeCompare(text(a.createdAt)))
    .map((r) => ({
      ...r,
      propertyTitle: text(names.get(String(r.propertyId))),
    }))
}
export async function newLead(
  table: 'enquiries' | 'site_visits',
  p: Record<string, unknown>,
) {
  const listing = await one('properties', {
    id: String(p.propertyId),
    publicationStatus: 'published',
  })
  if (!listing) throw new AppError(404, 'Property not found.')
  const id = randomUUID()
  await insert(table, {
    ...p,
    id,
    agencyId: listing.agencyId,
    status: table === 'enquiries' ? 'new' : 'requested',
    createdAt: now(),
  })
  return { id }
}
export async function recordEvent(
  propertyId: string,
  eventType: string,
  source: string,
) {
  const p = await one('properties', {
    id: propertyId,
    publicationStatus: PUBLIC,
  })
  if (!p) throw new AppError(404, 'Property not found.')
  await insert('property_events', {
    id: randomUUID(),
    propertyId,
    agencyId: p.agencyId,
    eventType,
    source,
    createdAt: now(),
  })
}
async function recentInventory(s: Session) {
  const records = await list('properties', { agencyId: s.agencyId })
  // A single hydration covers the latest four of each type and the combined
  // view. Switching tabs requires no additional database or browser requests.
  const active = records
    .filter((r) => r.publicationStatus !== 'archived')
    .sort((a, b) => text(b.updatedAt).localeCompare(text(a.updatedAt)))
  const latest = new Set(
    ['sale', 'rent'].flatMap((type) =>
      active.filter((row) => row.listingType === type).slice(0, 4),
    ),
  )
  const recent = await loadListings(
    active.filter((row) => latest.has(row)),
    s,
    'overview',
  )
  return { records, active, recent }
}
export async function overview(s: Session) {
  const [{ records, active, recent }, leads, visits, events] = await Promise.all([
    recentInventory(s),
    list('enquiries', { agencyId: s.agencyId }),
    list('site_visits', { agencyId: s.agencyId }),
    list('property_events', { agencyId: s.agencyId }),
  ])
  // These are the same agency-scoped events used by the overview totals.
  const views = new Map<string, number>()
  for (const event of events) {
    if (event.eventType !== 'view') continue
    const id = text(event.propertyId)
    views.set(id, (views.get(id) ?? 0) + 1)
  }
  const summary = (type?: Property['listingType']) =>
    summarisePortfolio(records, leads, visits, events, type)
  return {
    ...summary(),
    byType: { sale: summary('sale'), rent: summary('rent') },
    recent: recent.map(({ property }) => ({
      ...property,
      viewCount: views.get(property.id) ?? 0,
    })),
    rentals: active
      .filter(
        (row) => row.listingType === 'rent' && row.availabilityStatus === 'rented',
      )
      .map((row) => ({
        id: row.id,
        title: text(row.title),
        referenceNumber: text(row.referenceNumber),
        publicationStatus: row.publicationStatus as Property['publicationStatus'],
        leaseEndDate: text(row.leaseEndDate) || null,
      })),
  }
}
