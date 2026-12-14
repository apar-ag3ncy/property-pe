import type { ReactNode } from 'react'
import {
  Armchair,
  ArrowUpRight,
  Bath,
  BedDouble,
  Bike,
  BookOpen,
  Building2,
  CalendarDays,
  CarFront,
  Cctv,
  Check,
  CirclePlay,
  Compass,
  ConciergeBell,
  Construction,
  Dices,
  Dumbbell,
  FileDown,
  FileText,
  Footprints,
  House,
  KeyRound,
  Layers,
  MapPin,
  MapPinned,
  Maximize2,
  Ruler,
  Shield,
  SquareParking,
  Sun,
  ToyBrick,
  TrainFront,
  Trees,
  WavesLadder,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { areaLabel, dateLabel, readable, rupees } from '@/lib/presentation'
import type { Property } from '@/lib/server/types'
import styles from './listing-facts.module.css'

type Listing = { property: Property }

export function UnitRate({ property: p }: Listing) {
  if (p.price == null || p.priceDisplayType === 'on-request' || !p.carpetArea)
    return null
  return (
    <span className={styles.unit}>
      {p.priceDisplayType === 'starting-from' && 'From '}
      {rupees(Math.round(p.price / p.carpetArea))} per sq ft
      {p.listingType === 'rent' && <span className="sr-only"> per month</span>}
    </span>
  )
}

export function ListingCharges({ property: p }: Listing) {
  const costs = [
    ['Maintenance', p.maintenanceCharges],
    ['Parking', p.parkingCharges],
    ['Additional charges', p.additionalCharges],
  ] as const
  if (costs.every(([, value]) => value == null)) return null
  return (
    <dl className={styles.charges} aria-label="Additional costs">
      {costs.map(
        ([name, value]) =>
          value != null && (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{rupees(value)}</dd>
            </div>
          ),
      )}
    </dl>
  )
}

function count(
  value: number | null,
  singular: string,
  plural = singular + 's',
) {
  return value == null ? null : value + ' ' + (value === 1 ? singular : plural)
}

function parkingLabel(parking: string) {
  if (!parking || /parking/i.test(parking)) return parking
  if (parking === 'One space') return '1 parking space'
  if (parking === 'Two spaces') return '2 parking spaces'
  if (parking === 'No reserved space') return 'No reserved parking'
  return 'Parking · ' + parking
}

function Balcony() {
  return (
    <svg
      aria-hidden
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 13V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8M12 3v10M2 13h20M4 13v8m4-8v8m4-8v8m4-8v8m4-8v8M2 21h20" />
    </svg>
  )
}

function Highlights({ property: p }: Listing) {
  const facts: [LucideIcon | typeof Balcony, string | null][] = [
    [BedDouble, count(p.bedrooms, 'bedroom')],
    [Bath, count(p.bathrooms, 'bathroom')],
    [Balcony, count(p.balconies, 'balcony', 'balconies')],
    [Armchair, readable(p.furnishingStatus)],
    [CarFront, parkingLabel(p.parking)],
    [
      p.constructionStatus === 'ready-to-move' ? KeyRound : Construction,
      readable(p.constructionStatus),
    ],
    [Compass, p.facing && 'Facing ' + p.facing],
    [Layers, p.floorNumber == null ? count(p.totalFloors, 'floor') : null],
    [
      Ruler,
      p.builtUpArea == null ? null : areaLabel(p.builtUpArea) + ' built-up',
    ],
    [
      Maximize2,
      p.superBuiltUpArea == null
        ? null
        : areaLabel(p.superBuiltUpArea) + ' super built-up',
    ],
    [
      Building2,
      p.propertyAge == null ? null : count(p.propertyAge, 'year') + ' old',
    ],
    [
      CalendarDays,
      p.possessionDate && 'Possession · ' + dateLabel(p.possessionDate),
    ],
  ]
  if (!facts.some(([, value]) => value)) return null
  return (
    <ul aria-label="Property highlights" className={styles.facts}>
      {facts.map(
        ([Icon, value], index) =>
          value && (
            <li key={index}>
              <Icon aria-hidden size={21} />
              <span>{value}</span>
            </li>
          ),
      )}
    </ul>
  )
}

// Match whole amenity names so custom descriptions keep their original meaning.
const amenities: Record<string, LucideIcon> = {
  security: Shield,
  cctv: Cctv,
  parking: SquareParking,
  'visitor parking': CarFront,
  'power backup': Zap,
  'swimming pool': WavesLadder,
  pool: WavesLadder,
  gym: Dumbbell,
  gymnasium: Dumbbell,
  'fitness room': Dumbbell,
  garden: Trees,
  'terrace garden': Trees,
  'rooftop terrace': Sun,
  clubhouse: House,
  'play area': ToyBrick,
  "children's play area": ToyBrick,
  'jogging track': Footprints,
  'walking track': Footprints,
  'bicycle parking': Bike,
  'bike storage': Bike,
  'indoor games': Dices,
  'reading room': BookOpen,
  concierge: ConciergeBell,
}

function AmenityIcon({ name }: { name: string }) {
  if (name === 'lift' || name === 'elevator')
    return (
      <svg
        aria-hidden
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 5l2-2 2 2m4-2 2 2 2-2M4 21V9a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v12M12 8v13M2 21h20" />
      </svg>
    )
  const Icon = Object.hasOwn(amenities, name) ? amenities[name] : Check
  return <Icon aria-hidden size={21} />
}

function Amenities({ property: p }: Listing) {
  const items = [...new Set(p.amenities)].filter(
    (name) => !p.parking || name.trim().toLowerCase() !== 'parking',
  )
  if (!items.length) return null
  return (
    <section className={styles.amenities}>
      <h2>Amenities</h2>
      <ul>
        {items.map((name) => (
          <li key={name}>
            <AmenityIcon
              name={name.trim().toLowerCase().replaceAll('’', "'")}
            />
            <span>{name}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Location({
  address,
  maps,
  nearby,
}: {
  address: string
  maps: string
  nearby: string
}) {
  if (!address && !maps && !nearby) return null
  const Landmark = /\b(station|metro|railway)\b/i.test(nearby)
    ? TrainFront
    : MapPinned
  const content = (
    <>
      <span className={styles.pin} aria-hidden>
        <MapPin size={27} />
      </span>
      <span className={styles.address}>
        <strong>{address || 'Location'}</strong>
        {nearby && (
          <span>
            <Landmark size={16} aria-hidden />
            <span>
              <span className="sr-only">Nearby </span>
              {nearby}
            </span>
          </span>
        )}
      </span>
    </>
  )
  return maps ? (
    <a className={styles.location} href={maps} target="_blank" rel="noreferrer">
      {content}
      <span className={styles.mapLink}>
        View map <ArrowUpRight size={16} aria-hidden />
      </span>
    </a>
  ) : (
    <div className={styles.location}>{content}</div>
  )
}

export function ListingFooter({
  property: p,
  agentRegistration,
  children,
}: Listing & { agentRegistration?: string; children: ReactNode }) {
  const records = [
    ['Project', p.projectName],
    ['Developer', p.developerName],
    ['Project RERA', readable(p.reraStatus)],
    ['Project registration', p.reraNumber],
    ['Agent registration', agentRegistration],
  ].filter(([, value]) => value)
  // A lone RERA status fits next to the share action. Give longer records the full width.
  const fullRecord =
    records.length > (p.reraStatus ? 1 : 0) ||
    Boolean(p.developerDescription || p.reraVerificationUrl)
  const project = (records.length > 0 || fullRecord) && (
    <section className={styles.project} aria-label="Project and registration">
      <FileText size={17} aria-hidden />
      <div>
        {!!records.length && (
          <dl>
            {records.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {p.developerDescription && <p>{p.developerDescription}</p>}
        {p.reraVerificationUrl && (
          <a href={p.reraVerificationUrl} target="_blank" rel="noreferrer">
            View registration record <ArrowUpRight size={16} aria-hidden />
          </a>
        )}
      </div>
    </section>
  )
  return (
    <>
      {fullRecord && project}
      <footer className="detail-share">
        <div className={styles.reference}>
          {!fullRecord && project}
          <p>Ref. {p.referenceNumber}</p>
        </div>
        {children}
      </footer>
    </>
  )
}

export function ListingFacts({
  property: p,
  address,
  maps,
}: Listing & {
  address: string
  maps: string
}) {
  const files = p.media.filter(
    (m) => m.kind === 'floor-plan' || m.kind === 'brochure',
  )
  return (
    <div className={styles.summary}>
      <Highlights property={p} />
      <Amenities property={p} />
      <Location address={address} maps={maps} nearby={p.landmarks} />
      {(files.length > 0 || p.videoUrl) && (
        <section className={styles.media} aria-label="Plans and media">
          {files.map((file) => (
            <a key={file.id} href={file.url} target="_blank" rel="noreferrer">
              <FileDown size={17} aria-hidden />
              <span>{file.name || readable(file.kind)}</span>
              <ArrowUpRight size={15} aria-hidden />
            </a>
          ))}
          {p.videoUrl && (
            <a href={p.videoUrl} target="_blank" rel="noreferrer">
              <CirclePlay size={17} aria-hidden />
              Watch property video <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
        </section>
      )}
    </div>
  )
}
