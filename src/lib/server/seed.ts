import type { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomUUID, scryptSync } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { localDir, type Row, type Table } from './store'
export const demoAgency = 'e569f92e-28bb-413f-976e-b743a054735a'
export const demoUser = 'ce247631-9b45-4bc2-af49-ff22ef894111'
export const demoEmail = 'broker@propertype.example'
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
]
export function seedLocal(db: DatabaseSync) {
  db.exec('BEGIN IMMEDIATE')
  try {
    if (
      db
        .prepare("SELECT value FROM workspace_meta WHERE key='initialized'")
        .get()
    ) {
      db.exec('COMMIT')
      return
    }
    const add = (table: Table, row: Row) =>
      db
        .prepare('INSERT INTO ' + table + '(id,record) VALUES (?,?)')
        .run(row.id, JSON.stringify(row))
    const stamp = new Date().toISOString()
    add('agencies', {
      id: demoAgency,
      name: 'Property Pe',
      phone: '',
      email: '',
      whatsappNumber: '',
      agentReraNumber: '',
      defaultCardTheme: 'signature',
      updatedAt: stamp,
    })
    add('profiles', {
      id: demoUser,
      agencyId: demoAgency,
      email: demoEmail,
      fullName: 'Demo broker',
      role: 'broker',
    })
    for (const [index, s] of sample.entries()) {
      const id = randomUUID(),
        mediaIds = s.photos.map(() => randomUUID())
      const time = new Date(Date.parse(stamp) - index * 86400000).toISOString()
      add('properties', {
        id,
        agencyId: demoAgency,
        createdBy: demoUser,
        title: s.title,
        slug: s.slug,
        referenceNumber: 'PP-' + (1001 + index),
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
        add('property_media', {
          id: mediaIds[i],
          agencyId: demoAgency,
          propertyId: id,
          storagePath: '/homes/' + photo + '.jpg',
          kind: 'image',
          alt: s.title + (i ? ' interior' : ' exterior'),
          name: photo + '.jpg',
          contentType: 'image/jpeg',
          createdAt: stamp,
        }),
      )
    }
    const password =
      process.env.PROPERTY_PE_DEMO_PASSWORD ||
      randomBytes(20).toString('base64url')
    const salt = randomBytes(16).toString('hex')
    db.prepare(
      "INSERT INTO workspace_meta(key,value) VALUES ('password',?)",
    ).run(salt + ':' + scryptSync(password, salt, 64).toString('hex'))
    writeFileSync(
      path.join(localDir(), 'demo-login'),
      JSON.stringify({ email: demoEmail, password }),
      { mode: 0o600 },
    )
    db.prepare(
      "INSERT INTO workspace_meta(key,value) VALUES ('initialized','1')",
    ).run()
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
}
