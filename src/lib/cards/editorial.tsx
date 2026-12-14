/* eslint-disable @next/next/no-img-element -- Embedded photography in ImageResponse. */
import { SignatureIcon } from './signature'

// Rotate each floor of the silver tower a little further around the same axis.
// Draw from the foot up so the near edges overlap the floor below.
export function SilverTower({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200">
      <defs>
        <linearGradient id="silver" x1="0%" y1="0%" x2="100%" y2="18%">
          <stop offset="0%" stopColor="#515151" />
          <stop offset="29%" stopColor="#fafafa" />
          <stop offset="56%" stopColor="#b1b1b1" />
          <stop offset="80%" stopColor="#f5f5f5" />
          <stop offset="100%" stopColor="#888888" />
        </linearGradient>
      </defs>
      {Array.from({ length: 11 }, (_, floor) => {
        const corners = Array.from({ length: 4 }, (_, i) => {
          const angle = ((i * 90 + floor * 9 + 7) * Math.PI) / 180
          return [
            Math.round(100 + 94 * Math.cos(angle)),
            Math.round(157 - floor * 12 + 33 * Math.sin(angle)),
          ]
        })
        return (
          <g key={floor}>
            {corners.map(([x, y], i) => {
              const [u, v] = corners[(i + 1) % 4]
              if (u >= x) return null
              const gray = Math.round(12 + (v - y + 47) * 0.85)
              return (
                <path
                  key={i}
                  d={`M${x} ${y}L${u} ${v}v6L${x} ${y + 6}Z`}
                  fill={`rgb(${gray},${gray},${gray})`}
                />
              )
            })}
            <path
              d={'M' + corners.map((point) => point.join(' ')).join('L') + 'Z'}
              fill="url(#silver)"
              stroke="#484848"
              strokeWidth="0.8"
            />
          </g>
        )
      })}
    </svg>
  )
}

// Extend the print into the areas covered by story app controls.
export function StoryLines() {
  return (
    <svg
      width="1080"
      height="1920"
      viewBox="0 0 1080 1920"
      style={{ position: 'absolute', top: 0, left: 0 }}
    >
      {['', 'rotate(180 540 960)'].map((transform) => (
        <g key={transform} transform={transform} fill="none" stroke="#b4b4b4">
          {Array.from({ length: 22 }, (_, i) => (
            <path
              key={i}
              d={`M-20 ${130 - i * 13}Q380 ${-120 + i * 15} 690 ${80 - i * 10}T1100 ${202 - i * 11}`}
              strokeWidth="1.5"
            />
          ))}
        </g>
      ))}
    </svg>
  )
}

export function EditorialPhoto({
  cover,
  views,
  wide,
}: {
  cover?: string | null
  views?: string
  wide: boolean
}) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        overflow: 'hidden',
        flex: 1,
        borderRadius: wide ? 18 : 32,
        background: '#c8c8c8',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {cover ? (
        <img
          alt=""
          src={cover}
          style={{
            position: 'absolute',
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
      ) : (
        <SilverTower size={wide ? 210 : 240} />
      )}
      {views && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            position: 'absolute',
            bottom: wide ? 20 : 28,
            right: wide ? 20 : 28,
            borderRadius: 60,
            padding: wide ? '10px 19px' : '14px 24px',
            fontSize: wide ? 22 : 31,
            gap: wide ? 9 : 12,
            background: 'rgba(255,255,255,0.91)',
          }}
        >
          <SignatureIcon name="eye" size={wide ? 24 : 34} color="#111" />
          {views}
        </div>
      )}
    </div>
  )
}
