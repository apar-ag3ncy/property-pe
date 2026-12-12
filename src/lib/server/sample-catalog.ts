import 'server-only'
import { stationHomes } from './station-samples'
import type { Row } from './store'

export const demoAgency = 'e569f92e-28bb-413f-976e-b743a054735a'
const sample = [
  {
    title: 'Palm Court',
    slug: 'palm-court-1001',
    locality: 'Bandra West',
    area: 1460,
    price: 52500000,
    beds: 3,
    photos: ['palm-court', 'palm-living'],
    sale: true,
    description:
      'A three-bedroom apartment with an open living and dining area, deep balconies and space for a home office.',
  },
  {
    title: 'Harbour House',
    slug: 'harbour-house-1002',
    locality: 'Worli',
    area: 910,
    price: 135000,
    beds: 2,
    photos: ['harbour-house'],
    sale: false,
    description:
      'A two-bedroom apartment with an open kitchen, a separate utility area and a bright living room.',
  },
  {
    title: 'The Courtyard',
    slug: 'the-courtyard-1003',
    locality: 'Chembur',
    area: 1240,
    price: 28500000,
    beds: 3,
    photos: ['courtyard'],
    sale: true,
    description:
      'A three-bedroom home with a shared courtyard, a generous dining area and a quiet study corner.',
  },
  {
    title: 'Lakeview Loft',
    slug: 'lakeview-loft-1004',
    locality: 'Powai',
    area: 840,
    price: 82000,
    beds: 2,
    photos: ['lakeview'],
    sale: false,
    description:
      'An airy two-bedroom rental with a practical layout and room for a work desk.',
  },
  ...stationHomes,
]

export function sampleCatalog(stamp: string) {
  const agency = {
    id: demoAgency,
    name: 'Property Pe',
    phone: '',
    email: '',
    whatsappNumber: '',
    agentReraNumber: '',
    defaultCardTheme: 'signature',
    updatedAt: stamp,
  }
  const properties: Row[] = []
  const media: Row[] = []
  for (const [index, s] of sample.entries()) {
    const reference = 1001 + index
    const idFor = (offset: number) =>
      'a243e5fc-08c4-414c-8d12-' +
      String(reference * 100 + offset).padStart(12, '0')
    const id = idFor(0)
    const mediaIds = s.photos.map((_, i) => idFor(i + 1))
    const time = new Date(Date.parse(stamp) - index * 86400000).toISOString()
    properties.push({
      id,
      agencyId: demoAgency,
      title: s.title,
      slug: s.slug,
      referenceNumber: 'PP-' + reference,
      propertyType: 'apartment',
      listingType: s.sale ? 'sale' : 'rent',
      configuration: s.beds + ' BHK',
      carpetArea: s.area,
      price: s.price,
      priceDisplayType: 'amount',
      negotiable: false,
      city: 'Mumbai',
      state: 'Maharashtra',
      locality: s.locality,
      shortDescription: s.description,
      description: s.description,
      bedrooms: s.beds,
      bathrooms: 2,
      balconies: 1,
      parking: 'One space',
      furnishingStatus: 'Semi-furnished',
      availabilityStatus: 'available',
      constructionStatus: 'ready-to-move',
      reraStatus: 'unverified',
      amenities: ['Lift', 'Security', 'Parking'],
      ...('details' in s ? s.details : {}),
      publicationStatus: 'published',
      cardTheme: 'signature',
      cardVersion: time,
      mediaOrder: mediaIds,
      coverMediaId: mediaIds[0],
      createdAt: time,
      updatedAt: time,
      publishedAt: time,
    })
    s.photos.forEach((photo, i) =>
      media.push({
        id: mediaIds[i],
        agencyId: demoAgency,
        propertyId: id,
        storagePath: '/homes/' + photo + '.jpg',
        kind: 'image',
        alt: 'photoAlt' in s ? s.photoAlt : s.title + (i ? ' interior' : ' exterior'),
        name: photo + '.jpg',
        contentType: 'image/jpeg',
        createdAt: stamp,
      }),
    )
  }
  return { agencies: [agency], properties, property_media: media }
}

const preview = sampleCatalog('2026-12-11T00:00:00.000Z')
export function previewRows(table: string): Row[] {
  if (table === 'properties' || table === 'property_media' || table === 'agencies')
    return preview[table]
  return []
}
