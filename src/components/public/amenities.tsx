import {
  Bike,
  BookOpen,
  Bubbles,
  CarFront,
  Cctv,
  Check,
  Clapperboard,
  CloudRain,
  Coffee,
  ConciergeBell,
  Dices,
  Drama,
  Dumbbell,
  Flame,
  Footprints,
  Gamepad2,
  HandPlatter,
  House,
  PhoneCall,
  Shield,
  SquareParking,
  Sun,
  Sunset,
  ToyBrick,
  TreeDeciduous,
  Trees,
  Waves,
  WavesLadder,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { Property } from '@/lib/server/types'
import styles from './listing-facts.module.css'

// Line drawings use the same 24-unit grid and stroke as the Lucide symbols.
const lift = 'M6 5l2-2 2 2m4-2 2 2 2-2M4 21V9a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v12M12 8v13M2 21h20'
const court = 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM12 4v5m0 6v5M2 9h3v6H2m20-6h-3v6h3M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0Z'
const lotus = 'M12 20C6 20 2 16 2 9c6 0 10 5 10 11Zm0 0c6 0 10-4 10-11-6 0-10 5-10 11ZM7.5 10.5C8 7.5 10 5 12 3c2 2 4 4.5 4.5 7.5'
const shuttle = 'M4 5q2-3 5-1 3-3 6 0 3-2 5 1l-5 11H9ZM9 16v2a3 3 0 0 0 6 0v-2M9 4l2 12m4-12-2 12'
const racquet = 'M10 14c-2.4-2.4-1.4-6.3 1.4-9 2.7-2.7 6.4-3.5 8.8-1.2 2.3 2.4 1.5 6.1-1.2 8.8-2.7 2.8-6.6 3.8-9 1.4ZM3 21l7-7M16 20a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z'

// Keep custom names verbatim. Only match whole labels so, for example,
// visitor parking never implies an allocated space for the apartment.
const symbols: Record<string, LucideIcon | string> = {
  security: Shield,
  cctv: Cctv,
  intercom: PhoneCall,
  lift,
  elevator: lift,
  parking: SquareParking,
  'car parking': SquareParking,
  'visitor parking': CarFront,
  'power backup': Zap,
  'piped gas': Flame,
  'rainwater harvesting': CloudRain,
  'swimming pool': WavesLadder,
  pool: WavesLadder,
  "kids' pool": Waves,
  jacuzzi: Bubbles,
  gym: Dumbbell,
  gymnasium: Dumbbell,
  'fitness room': Dumbbell,
  'yoga room': lotus,
  'yoga centre': lotus,
  'yoga and meditation area': lotus,
  'meditation area': lotus,
  garden: Trees,
  park: TreeDeciduous,
  'terrace garden': Trees,
  'landscaped gardens': Trees,
  'podium garden': Trees,
  "seniors' garden": Trees,
  'sky garden': Trees,
  'rooftop terrace': Sun,
  'sky deck': Sunset,
  'rooftop café': Coffee,
  'rooftop cafe': Coffee,
  clubhouse: House,
  'play area': ToyBrick,
  "children's play area": ToyBrick,
  'sports court': court,
  'sports courts': court,
  'squash court': racquet,
  'badminton court': shuttle,
  'jogging track': Footprints,
  'walking track': Footprints,
  'jogging and cycling track': Bike,
  'cycling and jogging track': Bike,
  'bicycle parking': Bike,
  'bike storage': Bike,
  'indoor games': Dices,
  'games room': Gamepad2,
  'games lounge': Gamepad2,
  'reading room': BookOpen,
  library: BookOpen,
  'mini theatre': Clapperboard,
  amphitheatre: Drama,
  'banquet hall': HandPlatter,
  concierge: ConciergeBell,
}

function AmenityIcon({ name }: { name: string }) {
  const Icon = Object.hasOwn(symbols, name) ? symbols[name] : Check
  if (typeof Icon !== 'string') return <Icon aria-hidden size={21} />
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
      <path d={Icon} />
    </svg>
  )
}

export function Amenities({
  property,
}: {
  property: Pick<Property, 'amenities' | 'parking'>
}) {
  const items = new Map<string, string>()
  for (const raw of property.amenities) {
    const label = raw.trim().replace(/\s+/g, ' ')
    const key = label.toLowerCase().replaceAll('’', "'")
    if (!key || items.has(key)) continue
    if (property.parking.trim() && (key === 'parking' || key === 'car parking'))
      continue
    items.set(key, label)
  }
  if (!items.size) return null
  return (
    <section className={styles.amenities} aria-labelledby="amenities-title">
      <h2 id="amenities-title">Amenities</h2>
      <ul>
        {Array.from(items, ([key, label]) => (
          <li key={key}>
            <span className={styles.symbol}>
              <AmenityIcon name={key} />
            </span>
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
