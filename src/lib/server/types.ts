export type Theme = 'signature' | 'editorial' | 'classic'
export type MediaKind = 'image' | 'floor-plan' | 'brochure'
export interface Media {
  id: string
  url: string
  kind: MediaKind
  alt: string
  name: string
  displayOrder: number
  isCover: boolean
}
export interface Agency {
  id: string
  name: string
  email: string
  phone: string
  whatsappNumber: string
  agentReraNumber: string
  defaultCardTheme: Theme
  updatedAt: string
}
export interface Session {
  agencyId: string
  userId: string
  email: string
  name: string
}
export interface Company {
  id: string
  name: string
  description: string
  website: string
}
export interface Project {
  id: string
  name: string
  developerId: string | null
  description: string
  address: string
  locality: string
  city: string
  state: string
  latitude: number | null
  longitude: number | null
  constructionStatus: string
  possessionDate: string
  reraStatus: string
  reraNumber: string
  reraVerificationUrl: string
}
export interface Property {
  id: string
  agencyId: string
  slug: string
  referenceNumber: string
  viewCount: number
  title: string
  propertyType: string
  listingType: 'sale' | 'rent'
  configuration: string
  shortDescription: string
  description: string
  price: number | null
  priceDisplayType: string
  annualInterestPercent?: number
  maintenanceCharges: number | null
  parkingCharges: number | null
  additionalCharges: number | null
  negotiable: boolean
  carpetArea: number | null
  builtUpArea: number | null
  superBuiltUpArea: number | null
  floorNumber: number | null
  totalFloors: number | null
  bedrooms: number | null
  bathrooms: number | null
  balconies: number | null
  parking: string
  facing: string
  furnishingStatus: string
  propertyAge: number | null
  constructionStatus: string
  availabilityStatus: string
  /** Agency workspace only. Public projections omit the field entirely. */
  leaseEndDate?: string | null
  possessionDate: string
  address: string
  locality: string
  city: string
  state: string
  postalCode: string
  latitude: number | null
  longitude: number | null
  mapsUrl: string
  landmarks: string
  reraStatus: string
  reraNumber: string
  reraVerificationUrl: string
  developerId: string | null
  projectId: string | null
  developerName: string
  projectName: string
  developerDescription: string
  amenities: string[]
  videoUrl: string
  coverUrl: string
  images: string[]
  media: Media[]
  mediaOrder: string[]
  coverMediaId: string | null
  cardTheme: Theme
  cardVersion: string
  publicationStatus: 'draft' | 'published' | 'archived'
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}
export interface Lead {
  id: string
  propertyId: string
  propertyTitle: string
  customerName: string
  customerPhone: string
  customerEmail: string
  message: string
  status: string
  createdAt: string
  preferredDate?: string
  preferredTime?: string
}
