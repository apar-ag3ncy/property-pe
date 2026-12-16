import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import {
  ArrowUpRight,
  BedDouble,
  Building2,
  Layers,
  MapPin,
  Maximize2,
} from 'lucide-react'
import { browseCatalog } from '@/lib/server/data'
import { isDemo, isPublicPreview } from '@/lib/server/validation'
import {
  areaLabel,
  cardRateLabel,
  locationLabel,
  priceLabel,
  readable,
  shareImagePath,
  summary,
} from '@/lib/presentation'
import { siteOrigin } from '@/lib/site'
import { BrandHeader, SaveButton } from '@/components/public/chrome'
import { ShareCard } from '@/components/public/share'
import { MapLink } from '@/components/public/map-link'
import { EmiIllustration } from '@/components/public/finance-options'
import {
  ContactActions,
  Gallery,
  ViewEvent,
} from '@/components/public/detail-actions'
import {
  ListingFacts,
  ListingFooter,
  ListingCharges,
  UnitRate,
} from '@/components/public/listing-facts'
import '@/components/public/detail-desktop.css'
const resolve = cache(async (slug: string) =>
  (await browseCatalog()).find(({ property }) => property.slug === slug),
)
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params,
    p = (await resolve(slug))?.property
  if (!p) return { title: 'Property unavailable', robots: { index: false } }
  const site = siteOrigin(),
    url = site + '/p/' + encodeURIComponent(p.slug)
  const socialImage = site + shareImagePath(p)
  const title = p.title + ' · ' + locationLabel(p),
    description = [
      isPublicPreview() ? 'Sample listing' : '',
      p.configuration,
      cardRateLabel(p),
      'Explore Rates',
    ]
      .filter(Boolean)
      .join(' · ')
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: 'Property Pe',
      title,
      description,
      url,
      images: [
        {
          url: socialImage,
          width: 1200,
          height: 630,
          alt: p.title + ' property card',
          type: 'image/jpeg',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [socialImage],
    },
  }
}
export default async function PropertyPage({ params }: Props) {
  const { slug } = await params,
    listing = await resolve(slug)
  if (!listing) notFound()
  const p = listing.property
  const preview = isPublicPreview()
  const a = preview ? null : listing.agency,
    site = siteOrigin(),
    s = summary(p)
  const gallery = [...new Set([p.coverUrl, ...p.images].filter(Boolean))]
  const loc = locationLabel(p)
  const address = [p.address, p.locality, p.city, p.state, p.postalCode]
    .filter(Boolean)
    .join(', ')
  const { latitude, longitude } = p
  const hasPin = latitude != null && longitude != null
  const query = hasPin ? `${latitude},${longitude}` : address
  const maps =
    p.mapsUrl ||
    (query
      ? 'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(query)
      : '')
  const coordinates = hasPin
    ? `${Math.abs(latitude).toFixed(4)}° ${latitude < 0 ? 'S' : 'N'}, ` +
      `${Math.abs(longitude).toFixed(4)}° ${longitude < 0 ? 'W' : 'E'}`
    : undefined
  return (
    <>
      {!preview && <ViewEvent id={p.id} />}
      <BrandHeader back preview={preview}>
        <div className="detail-top-actions">
          <ShareCard property={s} siteUrl={site} iconOnly preview={preview} />
          <SaveButton id={p.id} title={p.title} />
        </div>
      </BrandHeader>
      <main
        className={
          'detail-body' + (gallery.length ? '' : ' detail-without-media')
        }
      >
        <Gallery
          images={gallery}
          title={p.title}
          location={
            maps ? { href: maps, label: loc || p.title, coordinates } : undefined
          }
        />
        <header
          className="detail-overview"
          id="rates"
          tabIndex={-1}
          aria-labelledby="property-name"
        >
          <div className="detail-status">
            <span>
              <i />
              {p.listingType === 'rent' ? 'For rent' : 'For sale'}
            </span>
            <span>
              {p.floorNumber != null && readable(p.propertyType) + ' · '}
              {preview ? 'Sample listing' : readable(p.availabilityStatus)}
            </span>
          </div>
          <h1 className="detail-title" id="property-name">
            {p.title}
          </h1>
          {loc && (
            <p className="detail-location">
              <MapLink href={maps} variant="locality">
                <MapPin size={16} aria-hidden />
                {loc} <ArrowUpRight size={14} aria-hidden />
              </MapLink>
            </p>
          )}
          <div className="listing-rate-panel">
            <div className="price-line">
              <strong>{priceLabel(p)}</strong>
              {p.negotiable && <small>Negotiable</small>}
              <UnitRate property={p} />
            </div>
            <EmiIllustration key={s.id} property={s} />
          </div>
          <ListingCharges property={p} />
          <div className="spec-strip">
            {p.configuration && (
              <div>
                <BedDouble size={20} />
                <strong>{p.configuration}</strong>
                <small>Configuration</small>
              </div>
            )}
            {p.carpetArea != null && (
              <div>
                <Maximize2 size={20} />
                <strong>{areaLabel(p.carpetArea)}</strong>
                <small>Carpet area</small>
              </div>
            )}
            {p.floorNumber != null ? (
              <div>
                <Layers size={20} />
                <strong>
                  {p.floorNumber}
                  {p.totalFloors != null ? ' of ' + p.totalFloors : ''}
                </strong>
                <small>Floor</small>
              </div>
            ) : (
              <div>
                <Building2 size={20} />
                <strong>{readable(p.propertyType)}</strong>
                <small>Property type</small>
              </div>
            )}
          </div>
        </header>
        <div className="detail-story">
          <ListingFacts property={p} address={address} maps={maps} />
          <ListingFooter property={p} agentRegistration={a?.agentReraNumber}>
            <ShareCard property={s} siteUrl={site} preview={preview} />
          </ListingFooter>
        </div>
        {!preview && (
          <aside
            className="detail-contact-panel"
            aria-label="Contact the agent"
          >
            {a && (
              <section
                className={
                  'broker-contact' +
                  (a.email || a.phone || a.whatsappNumber
                    ? ''
                    : ' broker-credit-only')
                }
              >
                <p className="detail-listed-by">Listed by</p>
                <h2>{a.name}</h2>
                {a.email && <a href={'mailto:' + a.email}>{a.email}</a>}
                {a.phone && (
                  <a href={'tel:' + a.phone.replace(/[^+\d]/g, '')}>
                    {a.phone}
                  </a>
                )}
              </section>
            )}
            <ContactActions
              property={s}
              phone={a?.phone || ''}
              whatsapp={a?.whatsappNumber || ''}
              siteUrl={site}
            />
          </aside>
        )}
        {!preview && isDemo() && (
          <p className="demo-note">
            Local demo workspace · Illustrative property collection
          </p>
        )}
      </main>
    </>
  )
}
