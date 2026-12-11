import type { Metadata } from 'next'
import { cache, type ReactNode } from 'react'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import {
  ArrowUpRight,
  BedDouble,
  Building2,
  Check,
  ChevronDown,
  FileDown,
  Layers,
  MapPin,
  Maximize2,
} from 'lucide-react'
import { getAgency, getPublishedProperty } from '@/lib/server/data'
import { isDemo, isPublicPreview } from '@/lib/server/validation'
import {
  areaLabel,
  cardPath,
  cardRateLabel,
  dateLabel,
  emiAssumptionsLabel,
  emiEstimate,
  locationLabel,
  priceLabel,
  readable,
  rupees,
  summary,
} from '@/lib/presentation'
import { siteOrigin } from '@/lib/site'
import { BrandHeader, SaveButton } from '@/components/public/chrome'
import { ShareCard } from '@/components/public/share'
import {
  ContactActions,
  Gallery,
  ViewEvent,
} from '@/components/public/detail-actions'
import '@/components/public/detail-desktop.css'
export const dynamic = 'force-dynamic'
const resolve = cache(getPublishedProperty)
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params,
    p = await resolve(slug)
  if (!p) return { title: 'Property unavailable', robots: { index: false } }
  const site = siteOrigin(),
    url = site + '/p/' + encodeURIComponent(p.slug)
  const socialImage = site + cardPath(p) + '&social=1'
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
function Rows({
  items,
}: {
  items: [string, string | number | null | undefined][]
}) {
  return (
    <dl className="detail-rows">
      {items
        .filter(([, v]) => v != null && v !== '')
        .map(([label, v]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  )
}
function Disclosure({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <details className="detail-group">
      <summary>
        {title}
        <ChevronDown size={18} />
      </summary>
      <div>{children}</div>
    </details>
  )
}
export default async function PropertyPage({ params }: Props) {
  const { slug } = await params,
    p = await resolve(slug)
  if (!p) notFound()
  const preview = isPublicPreview()
  const a = preview ? null : await getAgency(p.agencyId),
    site = siteOrigin(),
    s = summary(p)
  const gallery = [...new Set([p.coverUrl, ...p.images].filter(Boolean))]
  const estimate = emiEstimate(p)
  const specs: [string, string | number | null][] = [
    ['Type', readable(p.propertyType)],
    ['Bedrooms', p.bedrooms],
    ['Bathrooms', p.bathrooms],
    ['Balconies', p.balconies],
    ['Floor', p.floorNumber],
    ['Total floors', p.totalFloors],
    ['Built-up area', p.builtUpArea && areaLabel(p.builtUpArea)],
    [
      'Super built-up area',
      p.superBuiltUpArea && areaLabel(p.superBuiltUpArea),
    ],
    ['Parking', p.parking],
    ['Facing', p.facing],
    ['Furnishing', p.furnishingStatus],
    ['Age', p.propertyAge != null ? p.propertyAge + ' years' : null],
    ['Construction', readable(p.constructionStatus)],
    ['Possession', p.possessionDate ? dateLabel(p.possessionDate) : null],
  ]
  const charges: [string, string | null][] = [
    [
      'Price per sq ft',
      p.price != null && p.carpetArea && p.priceDisplayType !== 'on-request'
        ? rupees(Math.round(p.price / p.carpetArea))
        : null,
    ],
    [
      'Maintenance',
      p.maintenanceCharges != null ? rupees(p.maintenanceCharges) : null,
    ],
    ['Parking', p.parkingCharges != null ? rupees(p.parkingCharges) : null],
    [
      'Additional charges',
      p.additionalCharges != null ? rupees(p.additionalCharges) : null,
    ],
    ['Negotiable', p.negotiable ? 'Yes' : null],
  ]
  const files = p.media.filter(
      (m) => m.kind === 'floor-plan' || m.kind === 'brochure',
    ),
    loc = locationLabel(p)
  const officialQR = p.media.find((m) => m.kind === 'rera-qr')
  const maps =
    p.mapsUrl ||
    (p.latitude != null && p.longitude != null
      ? 'https://www.google.com/maps/search/?api=1&query=' +
        p.latitude +
        ',' +
        p.longitude
      : '')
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
        <Gallery images={gallery} title={p.title} />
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
              {preview ? 'Sample listing' : readable(p.availabilityStatus)}
            </span>
          </div>
          <h1 className="detail-title" id="property-name">
            {p.title}
          </h1>
          {loc && (
            <p className="detail-location">
              <MapPin size={16} />
              {loc}
            </p>
          )}
          <div className="price-line">
            <strong>{priceLabel(p)}</strong>
            {p.negotiable && <small>Negotiable</small>}
          </div>
          {estimate && (
            <div className="emi-illustration">
              <strong>
                Estimated EMI · ₹{estimate.monthly.toLocaleString('en-IN')}
                /month
              </strong>
              <p>{emiAssumptionsLabel}</p>
              <p>
                {rupees(estimate.downPayment)} upfront and a{' '}
                {rupees(estimate.loan)} loan. Actual lender terms may vary.
              </p>
            </div>
          )}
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
                  {p.totalFloors ? ' of ' + p.totalFloors : ''}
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
          {(p.description || p.shortDescription) && (
            <section className="about-property">
              <h2>About this property</h2>
              {p.shortDescription && <p>{p.shortDescription}</p>}
              {p.description && p.description !== p.shortDescription && (
                <p>{p.description}</p>
              )}
            </section>
          )}
          <Disclosure title="Property details">
            <Rows items={specs} />
          </Disclosure>
          {charges.some(([, v]) => v != null) && (
            <Disclosure title="Price details">
              <Rows items={charges} />
            </Disclosure>
          )}
          {!!p.amenities.length && (
            <Disclosure title="Amenities">
              <ul className="amenities">
                {p.amenities.map((am) => (
                  <li key={am}>
                    <Check size={15} />
                    {am}
                  </li>
                ))}
              </ul>
            </Disclosure>
          )}
          {!!(loc || p.address || p.landmarks || maps) && (
            <Disclosure title="Location">
              <p>
                {[p.address, p.locality, p.city, p.state, p.postalCode]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              {p.landmarks && <p>Nearby · {p.landmarks}</p>}
              {maps && (
                <a
                  className="inline-link"
                  href={maps}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open map <ArrowUpRight size={16} />
                </a>
              )}
            </Disclosure>
          )}
          {!!(
            p.developerName ||
            p.projectName ||
            p.reraStatus ||
            a?.agentReraNumber
          ) && (
            <Disclosure title="Project & registration">
              <Rows
                items={[
                  ['Project', p.projectName],
                  ['Developer', p.developerName],
                  ['Project RERA status', readable(p.reraStatus)],
                  ['Project registration', p.reraNumber],
                  ['Agent registration', a?.agentReraNumber],
                ]}
              />
              {p.developerDescription && <p>{p.developerDescription}</p>}
              {p.reraVerificationUrl && (
                <a
                  className="inline-link"
                  href={p.reraVerificationUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  View registration record <ArrowUpRight size={16} />
                </a>
              )}
            </Disclosure>
          )}
          {(files.length > 0 || p.videoUrl) && (
            <Disclosure title="Plans & media">
              {files.map((f) => (
                <a
                  className="document-link"
                  href={f.url}
                  target="_blank"
                  rel="noreferrer"
                  key={f.id}
                >
                  <FileDown size={18} />
                  {f.name || readable(f.kind)}
                  <ArrowUpRight size={15} />
                </a>
              ))}
              {p.videoUrl && (
                <a
                  href={p.videoUrl}
                  className="inline-link"
                  target="_blank"
                  rel="noreferrer"
                >
                  Watch property video <ArrowUpRight size={16} />
                </a>
              )}
            </Disclosure>
          )}
          <section className="detail-share">
            <div>
              <h2>Property card</h2>
              <p>Ref. {p.referenceNumber}</p>
            </div>
            <ShareCard property={s} siteUrl={site} preview={preview} />
          </section>
          {officialQR && (
            <section className="official-registration">
              <Image
                src={officialQR.url}
                width={114}
                height={114}
                unoptimized
                alt="Broker-supplied project registration QR code"
              />
              <div>
                <h2>Project registration</h2>
                {p.reraNumber && <p>Project · {p.reraNumber}</p>}
                {a?.agentReraNumber && <p>Agent · {a.agentReraNumber}</p>}
                {p.reraVerificationUrl && (
                  <a
                    href={p.reraVerificationUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {new URL(p.reraVerificationUrl).hostname}
                    <ArrowUpRight size={13} />
                  </a>
                )}
              </div>
            </section>
          )}
        </div>
        {!preview && (
          <aside
            className="detail-contact-panel"
            aria-label="Contact the broker"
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
