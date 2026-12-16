import { z } from 'zod'
import { isGoogleMapsUrl } from '../presentation'
import { supabaseConfig } from './config'
export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
const str = (max = 300) => z.string().trim().max(max)
const url = str(1200).refine((v) => {
  if (!v) return true
  try {
    return ['https:', 'http:'].includes(new URL(v).protocol)
  } catch {
    return false
  }
}, 'Enter a full HTTP or HTTPS URL')
const date = str(10).refine(
  (v) =>
    !v ||
    (/^\d{4}-\d{2}-\d{2}$/.test(v) &&
      Number.isFinite(Date.parse(v + 'T00:00:00Z')) &&
      new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v),
  'Enter a valid date',
)
const numeric = z.number().finite().nonnegative().max(9999999999999).nullable()
const count = z.number().int().min(0).max(10000).nullable()
const uuid = z.string().uuid()
const id = uuid.nullable()
const phone = str(24).refine(
  (v) =>
    /^\+?[\d\s()-]+$/.test(v) &&
    v.replace(/\D/g, '').length >= 7 &&
    v.replace(/\D/g, '').length <= 15,
  'Enter a valid phone number',
)
const optionalPhone = z.union([z.literal(''), phone])
const email = z.union([z.literal(''), z.string().trim().email().max(254)])
export const themes = z.enum(['signature', 'editorial', 'classic'])
const rera = z.enum([
  '',
  'registered',
  'not-registered',
  'exempt',
  'not-applicable',
  'unverified',
])
const construction = z.enum([
  '',
  'ready-to-move',
  'under-construction',
  'upcoming',
])
const coordinates = {
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
}
const area = {
  address: str(600),
  locality: str(),
  city: str(),
  state: str(),
  ...coordinates,
}
const projectDetails = {
  constructionStatus: construction,
  possessionDate: date,
  reraStatus: rera,
  reraNumber: str(64),
  reraVerificationUrl: url,
}
export const company = z
  .object({ name: str(160).min(1), description: str(4000), website: url })
  .partial()
export const project = z
  .object({
    name: str(160).min(1),
    developerId: id,
    description: str(4000),
    ...area,
    ...projectDetails,
  })
  .partial()
export const property = z
  .object({
    title: str(160).min(1, 'Enter the property name'),
    propertyType: z.enum([
      'apartment',
      'villa',
      'independent-house',
      'office',
      'shop',
      'land',
      'other',
    ]),
    listingType: z.enum(['sale', 'rent']),
    configuration: str(50),
    shortDescription: str(320),
    description: str(6000),
    price: numeric,
    annualInterestPercent: z
      .number()
      .min(0.01)
      .max(100)
      .refine(
        (value) => Number(value.toFixed(2)) === value,
        'Enter the annual rate with at most two decimal places.',
      ),
    priceDisplayType: z.enum([
      'amount',
      'on-request',
      'starting-from',
      'fixed',
    ]),
    maintenanceCharges: numeric,
    parkingCharges: numeric,
    additionalCharges: numeric,
    negotiable: z.boolean(),
    carpetArea: numeric,
    builtUpArea: numeric,
    superBuiltUpArea: numeric,
    floorNumber: z.number().int().min(-20).max(10000).nullable(),
    totalFloors: count,
    bedrooms: count,
    bathrooms: count,
    balconies: count,
    parking: str(120),
    facing: str(80),
    furnishingStatus: str(80),
    propertyAge: numeric,
    availabilityStatus: z.enum(['available', 'reserved', 'sold', 'rented']),
    leaseEndDate: z.iso
      .date('Enter a valid lease end date')
      .refine(
        (value) => !value.startsWith('0000-'),
        'Enter a valid lease end date',
      )
      .nullable(),
    ...area,
    postalCode: str(16),
    mapsUrl: str(1200).refine(
      (value) => !value || isGoogleMapsUrl(value),
      'Enter a full HTTPS Google Maps link',
    ),
    landmarks: str(1200),
    ...projectDetails,
    developerId: id,
    projectId: id,
    projectName: str(160),
    developerName: str(160),
    developerDescription: str(4000),
    amenities: z.array(str(80).min(1)).max(40),
    videoUrl: url,
    mediaOrder: z.array(uuid).max(60),
    coverMediaId: id,
    cardTheme: themes,
  })
  .partial()
export const agency = z
  .object({
    name: str(160).min(1),
    email,
    phone: optionalPhone,
    whatsappNumber: optionalPhone,
    agentReraNumber: str(64),
    defaultCardTheme: themes,
  })
  .partial()
export const enquiry = z.object({
  propertyId: uuid,
  customerName: str(100).min(2),
  customerPhone: phone,
  customerEmail: email.optional(),
  message: str(2000).optional(),
})
export const visit = enquiry.extend({
  preferredDate: date.refine(
    (v) =>
      v >=
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date()),
    'Choose an upcoming date',
  ),
  preferredTime: str(50).min(1),
})
export const event = z.object({
  propertyId: uuid,
  eventType: z.enum(['view', 'share', 'whatsapp', 'call']),
  source: str(60).optional(),
})
export const login = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(300),
})
export const recovery = z.object({ email: z.string().trim().email().max(254) })
export const newPassword = z.object({
  accessToken: z.string().min(20).max(8000),
  refreshToken: z.string().min(8).max(1000),
  password: z.string().min(10).max(200),
})
export const enquiryStatus = z.enum([
  'new',
  'contacted',
  'interested',
  'site-visit-scheduled',
  'closed',
])
export const visitStatus = z.enum([
  'requested',
  'scheduled',
  'completed',
  'cancelled',
])
export const mediaKind = z.enum(['image', 'floor-plan', 'brochure'])
export function isPublicPreview() {
  const { url, authKey, serviceKey, edgeToken } = supabaseConfig()
  return (
    process.env.PROPERTY_PE_PUBLIC_PREVIEW === '1' &&
    !url &&
    !authKey &&
    !serviceKey &&
    !edgeToken
  )
}
export const isDemo = () =>
  process.env.PROPERTY_PE_DEMO === '1' &&
  !process.env.VERCEL &&
  process.env.PROPERTY_PE_PUBLIC_PREVIEW !== '1'
export const now = () => new Date().toISOString()
