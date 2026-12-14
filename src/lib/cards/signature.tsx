import type { cardRate } from '@/lib/presentation'

// ImageResponse uses embedded SVGs so the symbols also render in exported JPEGs.
const paths = {
  pin: 'M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 1 1 15 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  bed: 'M2 20v-7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v7M2 17h20M4 11V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5M12 5v6',
  area: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 16l8-8m-5 0h5v5',
  building: 'M4 21V4l10-2v19M14 8l6 2v11M2 21h20M8 8h2m-2 4h2m-2 4h2',
  eye: 'M1.5 12S5 4.8 12 4.8 22.5 12 22.5 12 19 19.2 12 19.2 1.5 12 1.5 12ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  arrow: 'M5 19 19 5M6 5h13v13',
}

export function SignatureIcon({
  name,
  size,
  color = 'white',
}: {
  name: keyof typeof paths
  size: number
  color?: string
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={name === 'arrow' ? 2.6 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// Repeat the pitched outline of the Property Pe mark behind the rate action.
export function Facade({ width }: { width: number }) {
  return (
    <svg
      width={width}
      height={Math.round(width * 0.78)}
      viewBox="0 0 600 468"
      style={{ position: 'absolute', bottom: 0, right: 0 }}
    >
      {Array.from({ length: 20 }, (_, i) => (
        <path
          key={i}
          d={`M${12 + 29 * i} 475v-202L${509 + 29 * i} 36l110 47`}
          fill="none"
          stroke="#292929"
          strokeWidth="2"
        />
      ))}
    </svg>
  )
}

export function SignatureRate({
  teaser,
  scale,
  darkInk = false,
}: {
  teaser: ReturnType<typeof cardRate>
  scale: number
  darkInk?: boolean
}) {
  const amount = teaser.monthly?.replace('₹', '')
  if (!amount)
    return (
      <span
        style={{ fontSize: 52 * scale, fontWeight: 700, letterSpacing: -scale }}
      >
        {teaser.label}
      </span>
    )
  const size = (amount.length > 8 ? 61 : amount.length > 5 ? 80 : 94) * scale
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 * scale }}>
      <span
        style={{
          fontSize: 28 * scale,
          color: darkInk ? '#373737' : '#ccc',
          letterSpacing: 3 * scale,
        }}
      >
        EST. EMI FROM
      </span>
      <div style={{ display: 'flex', alignItems: 'center', fontWeight: 700 }}>
        {/* The bundled DIN font has no rupee glyph. */}
        <svg width={size * 0.51} height={size * 0.7} viewBox="0 0 51 70">
          <path
            fill={darkInk ? '#101010' : 'white'}
            d="M2 0h47l-4 8H32q3 3 4 8h13l-4 8h-9q-2 14-20 17l24 29H25L2 41v-8h9q12 0 14-9H0l4-8h21q-2-8-15-8H0Z"
          />
        </svg>
        <span
          style={{ fontSize: size, letterSpacing: -size * 0.04, lineHeight: 1 }}
        >
          {amount}
        </span>
        <span
          style={{
            fontSize: 38 * scale,
            color: darkInk ? '#363636' : '#ddd',
            marginLeft: 7 * scale,
            marginTop: size * 0.35,
          }}
        >
          /mo
        </span>
      </div>
    </div>
  )
}
