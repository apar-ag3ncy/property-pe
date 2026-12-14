/* eslint-disable @next/next/no-img-element -- ImageResponse embeds image bytes on the server. */
import type { CSSProperties, ReactNode } from 'react'
import type { Agency, Property, Theme } from '@/lib/server/types'
import { Facade, SignatureIcon, SignatureRate } from './signature'
import {
  areaLabel,
  cardRate,
  emiAssumptionsLabel,
  locationLabel,
  shareSizes,
  viewCountLabel,
} from '@/lib/presentation'

export const dimensions = {
  landscape: { width: 1200, height: 630 },
  ...shareSizes,
  square: { width: 1080, height: 1080 },
} as const
export type CardFormat = keyof typeof dimensions

export const signatureBlack = '#0c0c0c'

export function signaturePhotoSize(format: CardFormat) {
  if (format === 'landscape')
    return { width: 632, height: dimensions[format].height }
  return {
    width: dimensions[format].width,
    height: format === 'square' ? 696 : format === 'story' ? 1210 : 910,
  }
}

// Only photography and backgrounds should sit beneath story controls.
const storyInsets = { top: 240, side: 48, bottom: 270 }
const storyPadding = `${storyInsets.top}px ${storyInsets.side}px ${storyInsets.bottom}px`

type CardProps = {
  property: Property
  agency: Agency | null
  theme: Theme
  format: CardFormat
  // Undefined reserves a transparent slot for a photograph composed by Sharp.
  cover: string | null | undefined
  blackLogo: string
  whiteLogo: string
}

function Row({
  style,
  children,
}: {
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', ...style }}>
      {children}
    </div>
  )
}
function Column({
  style,
  children,
}: {
  style?: CSSProperties
  children: ReactNode
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', ...style }}>
      {children}
    </div>
  )
}
function trim(text: string | undefined, length: number) {
  const chars = Array.from((text || '').replace(/\s+/g, ' ').trim())
  return chars.length > length
    ? chars
        .slice(0, length - 1)
        .join('')
        .trimEnd() + '…'
    : chars.join('')
}
function pretty(text: string) {
  return text
    .replace(/[-_]+/g, ' ')
    .replace(/^./, (initial) => initial.toUpperCase())
}
function Logo({ src, size }: { src: string; size: number }) {
  return (
    <img
      alt=""
      src={src}
      width={size}
      height={Math.round((size * 599) / 680)}
    />
  )
}
function Photo({
  src,
  width,
  height,
}: {
  src: string | null | undefined
  width: number
  height: number
}) {
  return (
    <div
      style={{
        display: 'flex',
        position: 'relative',
        width,
        height,
        flexShrink: 0,
      }}
    >
      {src === undefined ? null : src ? (
        <img
          src={src}
          alt=""
          width={width}
          height={height}
          style={{ objectFit: 'cover' }}
        />
      ) : (
        <Column
          style={{
            width,
            height,
            alignItems: 'center',
            justifyContent: 'center',
            background: '#dedede',
          }}
        >
          <svg viewBox="0 0 160 100" width="160" height="100">
            <g fill="none" stroke="#898989" strokeWidth="2">
              <path d="M17 82V40l36-19 39 21v39M53 21v60M95 81V37l23-13 25 14v44M118 24v58M4 82h151" />
              <path d="m24 44 21-11m-21 21 21-11m-21 21 21-11m17-18 21 11m-21-1 21 11m-21-1 21 11" />
            </g>
          </svg>
        </Column>
      )}
    </div>
  )
}
function verificationHost(address: string) {
  try {
    const url = new URL(address)
    return ['http:', 'https:'].includes(url.protocol) ? url.host : ''
  } catch {
    return ''
  }
}
function CardTitle({
  text,
  size,
  lineHeight = 1.02,
}: {
  text: string
  size: number
  lineHeight?: number
}) {
  return (
    <div
      style={{
        display: 'flex',
        fontSize: size,
        fontWeight: 700,
        lineHeight,
        letterSpacing: -1.8,
        wordBreak: 'break-word',
      }}
    >
      {text}
    </div>
  )
}
function Specs({
  values,
  dark = false,
  scale = 26,
}: {
  values: string[]
  dark?: boolean
  scale?: number
}) {
  return (
    <Row
      style={{
        flexWrap: 'wrap',
        columnGap: 15,
        rowGap: 5,
        fontSize: scale,
        color: dark ? '#e3e3e3' : '#444',
      }}
    >
      {values.map((spec, i) => (
        <Row key={spec}>
          {i > 0 && <span style={{ marginRight: 15 }}>·</span>}
          {spec}
        </Row>
      ))}
    </Row>
  )
}
function RatesLabel({ size }: { size: number }) {
  return (
    <Row style={{ fontSize: size, fontWeight: 700, gap: 7, flexShrink: 0 }}>
      Explore Rates
      <svg width={size} height={size} viewBox="0 0 24 24">
        <path
          d="M5 19L19 5M6 5h13v13"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    </Row>
  )
}

export function CardLayout({
  property: p,
  agency,
  theme,
  format,
  cover,
  blackLogo,
  whiteLogo,
}: CardProps) {
  const { width, height } = dimensions[format]
  const wide = format === 'landscape'
  const square = format === 'square'
  const story = format === 'story'
  const detailSize = (landscape: number, standard: number) =>
    wide ? landscape : story ? Math.round(standard * 1.22) : standard
  const sample = theme === 'signature' && / · Sample$/i.test(p.title)
  const title = trim(
    (sample ? p.title.replace(/ · Sample$/i, '') : p.title) ||
      'Untitled property',
    wide && theme === 'signature' ? 50 : 71,
  )
  const place = trim(locationLabel(p) || p.state, 59)
  const area = p.carpetArea ? areaLabel(p.carpetArea) : ''
  const specs = [p.configuration, area].filter(Boolean)
  const teaser = cardRate(p)
  const rate = teaser.label.replace('₹', 'Rs. ')
  const assumptions = teaser.monthly ? emiAssumptionsLabel : ''
  const views = viewCountLabel(p.viewCount)
  const rates = <RatesLabel size={detailSize(22, 28)} />
  const desc = pretty(p.constructionStatus || '')
  const reference = trim(p.referenceNumber, 34)
  const rera =
    p.reraStatus === 'registered' && p.reraNumber
      ? 'RERA ' + trim(p.reraNumber, 32)
      : ''
  const agentRera = agency?.agentReraNumber
    ? 'Agent RERA ' + trim(agency.agentReraNumber, 32)
    : ''
  const host = verificationHost(p.reraVerificationUrl)
  const footer = [rera, agentRera, host].filter(Boolean).join('   /   ')
  const label = p.listingType === 'rent' ? 'For rent' : 'For sale'
  const credit = trim(
    p.developerName ||
      (agency?.name?.toLowerCase() !== 'property pe' ? agency?.name : ''),
    52,
  )
  const titleSize = (size: number) =>
    title.length > 46 ? size * 0.77 : title.length > 28 ? size * 0.87 : size
  const root: CSSProperties = {
    width,
    height,
    overflow: 'hidden',
    fontFamily: 'Property DIN',
    background: cover === undefined ? 'transparent' : '#fff',
    color: '#101010',
  }

  if (theme === 'signature') {
    const slot = signaturePhotoSize(format)
    const panel = wide ? width - slot.width : width
    const scale = panel / 1080
    const px = (v: number) => Math.round(v * scale)
    const inset = px(56)
    const long = title.length > 30 || place.length > 42 || !!footer
    const displaySize =
      title.length > 50
        ? 63
        : title.length > 30
          ? 78
          : title.length > 17
            ? 96
            : wide
              ? 126
              : 116
    const facts = [
      { icon: 'bed', value: trim(p.configuration, 16) },
      { icon: 'area', value: area },
      { icon: 'building', value: desc },
    ] as const
    const visibleFacts = facts.filter((fact) => fact.value)
    const meta = [credit, footer].filter(Boolean).join('   /   ')
    const tight = square || long
    const spacing = px(tight ? 22 : wide ? 64 : 36)

    return (
      <div
        style={{
          ...root,
          display: 'flex',
          position: 'relative',
          color: 'white',
          background: cover === undefined ? 'transparent' : signatureBlack,
        }}
      >
        <Photo src={cover} {...slot} />
        {!wide && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              width,
              height: slot.height,
              backgroundImage: story
                ? 'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.62) 24%, rgba(0,0,0,0) 42%, rgba(12,12,12,0.2) 55%, #0c0c0c 100%)'
                : 'linear-gradient(180deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.49) 16%, rgba(0,0,0,0) 36%, rgba(12,12,12,0.25) 55%, #0c0c0c 100%)',
            }}
          />
        )}
        <Facade width={px(story ? 860 : 580)} />
        <Column
          style={{
            position: 'absolute',
            right: 0,
            width: panel,
            height,
            padding:
              (story ? storyInsets.top : inset) +
              'px ' +
              inset +
              'px ' +
              (story ? storyInsets.bottom : px(44)) +
              'px',
            justifyContent: 'space-between',
          }}
        >
          <Row style={{ justifyContent: 'space-between', flexShrink: 0 }}>
            <Logo src={whiteLogo} size={px(132)} />
            <Row
              style={{
                gap: px(16),
                borderRadius: 100,
                background: '#101010',
                border: '1px solid #888',
                fontSize: px(29),
                letterSpacing: px(2),
                padding: px(17) + 'px ' + px(29) + 'px',
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  background: '#fff',
                  borderRadius: 50,
                  width: px(14),
                  height: px(14),
                }}
              />
              {label.toUpperCase()}
              {sample && (
                <span style={{ color: '#ccc', fontWeight: 400 }}>
                  {' '}
                  / SAMPLE
                </span>
              )}
            </Row>
          </Row>
          <Column style={{ gap: spacing, wordBreak: 'break-word' }}>
            <Column style={{ gap: px(12) }}>
              <CardTitle text={title} size={px(displaySize)} lineHeight={1} />
              {place && (
                <Row
                  style={{
                    gap: px(12),
                    fontSize: px(place.length > 40 ? 32 : 42),
                    color: '#efefef',
                  }}
                >
                  <SignatureIcon name="pin" size={px(42)} />
                  {place}
                </Row>
              )}
            </Column>
            {!!visibleFacts.length && (
              <Row
                style={{
                  gap: px(36),
                  paddingTop: px(8),
                  fontSize: px(
                    visibleFacts.map((item) => item.value).join('').length > 36
                      ? 30
                      : 36,
                  ),
                }}
              >
                {visibleFacts.map(({ icon, value }, i) => (
                  <Row key={icon} style={{ gap: px(16) }}>
                    {i > 0 && (
                      <span
                        style={{
                          width: 1,
                          height: px(36),
                          background: '#666',
                          marginRight: px(20),
                        }}
                      />
                    )}
                    <SignatureIcon name={icon} size={px(42)} />
                    {value}
                  </Row>
                ))}
              </Row>
            )}
            <Column
              style={{
                gap: px(10),
                borderTop: '1px solid #606060',
                paddingTop: spacing,
              }}
            >
              <Row style={{ justifyContent: 'space-between', gap: px(16) }}>
                <SignatureRate teaser={teaser} scale={scale} />
                <Row
                  style={{
                    gap: px(22),
                    borderRadius: 150,
                    background: '#fff',
                    color: '#0c0c0c',
                    padding:
                      px(13) +
                      'px ' +
                      px(13) +
                      'px ' +
                      px(13) +
                      'px ' +
                      px(36) +
                      'px',
                    fontSize: px(42),
                    fontWeight: 700,
                    letterSpacing: -scale,
                    flexShrink: 0,
                  }}
                >
                  Explore Rates
                  <Row
                    style={{
                      background: '#0c0c0c',
                      borderRadius: 80,
                      padding: px(18),
                    }}
                  >
                    <SignatureIcon name="arrow" size={px(44)} />
                  </Row>
                </Row>
              </Row>
              {assumptions && (
                <span style={{ fontSize: px(25), color: '#bbb' }}>
                  {assumptions}
                </span>
              )}
            </Column>
            <Column style={{ gap: px(8), color: '#c8c8c8', fontSize: px(26) }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row style={{ gap: px(12) }}>
                  {p.viewCount > 0 && (
                    <SignatureIcon name="eye" size={px(32)} />
                  )}
                  {p.viewCount > 0 ? views : ''}
                </Row>
                <span style={{ letterSpacing: px(3) }}>{reference}</span>
              </Row>
              {meta && <span style={{ fontSize: px(23) }}>{meta}</span>}
            </Column>
          </Column>
        </Column>
      </div>
    )
  }

  if (theme === 'editorial') {
    const border = wide ? 28 : storyInsets.side
    const radius = wide ? 26 : 44
    const compact = wide || square
    const description = [place, ...specs].filter(Boolean).join('  ·  ')
    const attribution = [credit, footer].filter(Boolean).join('   /   ')
    const rateSize = wide ? 36 : rate.length > 27 ? 40 : 50
    return (
      <Column
        style={{
          ...root,
          padding: story ? storyPadding : border,
          gap: wide ? 16 : square ? 24 : 34,
          background: '#ededeb',
          wordBreak: 'break-word',
        }}
      >
        <Row style={{ justifyContent: 'space-between' }}>
          <Logo src={blackLogo} size={wide ? 62 : square ? 80 : 96} />
          <Row style={{ gap: wide ? 18 : 26 }}>
            <span style={{ fontSize: detailSize(18, 25), color: '#565656' }}>
              {reference}
            </span>
            <Row
              style={{
                borderRadius: 99,
                background: '#fff',
                padding: wide ? '9px 18px' : '14px 28px',
                fontSize: detailSize(22, 30),
                fontWeight: 700,
                gap: 14,
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 12,
                  background: '#121212',
                }}
              />
              {label}
            </Row>
          </Row>
        </Row>
        <Column style={{ gap: wide ? 6 : 12 }}>
          <CardTitle
            text={title}
            size={titleSize(wide ? 52 : square ? 70 : 84)}
          />
          {description && (
            <span
              style={{
                color: '#474747',
                fontSize: wide ? 24 : square ? 32 : 36,
              }}
            >
              {description}
            </span>
          )}
        </Column>
        {/* Variable-length text gets priority over the photo crop. */}
        <Row
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: radius,
          }}
        >
          {cover ? (
            <img
              src={cover}
              alt=""
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <Photo src={null} width={width - border * 2} height={height} />
          )}
        </Row>
        <Column
          style={{
            padding: wide ? '16px 24px' : square ? '24px 32px' : '32px 36px',
            background: '#fff',
            borderRadius: radius,
            gap: compact ? 14 : 24,
          }}
        >
          <Row style={{ justifyContent: 'space-between', gap: 16 }}>
            <Column style={{ flex: 1, gap: 6 }}>
              <span style={{ fontSize: rateSize, fontWeight: 700 }}>
                {rate}
              </span>
              {assumptions && (
                <span style={{ fontSize: detailSize(18, 25), color: '#555' }}>
                  {assumptions}
                </span>
              )}
            </Column>
            <Row
              style={{
                padding: wide ? '16px 24px' : '25px 34px',
                background: '#121212',
                borderRadius: 99,
                color: '#fff',
                flexShrink: 0,
              }}
            >
              <RatesLabel size={wide ? 25 : 35} />
            </Row>
          </Row>
          <Row
            style={{
              justifyContent: 'space-between',
              borderTop: '2px dashed #ccc',
              paddingTop: compact ? 12 : 20,
              color: '#4b4b4b',
              fontSize: detailSize(20, 28),
            }}
          >
            <Row style={{ gap: 12 }}>
              <svg
                width={detailSize(22, 32)}
                height={detailSize(22, 32)}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M2 12S5.5 5 12 5s10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              {views}
            </Row>
            {desc && <span>{desc}</span>}
          </Row>
        </Column>
        {attribution && (
          <span style={{ fontSize: detailSize(17, 22), color: '#555' }}>
            {attribution}
          </span>
        )}
      </Column>
    )
  }

  // A full-bleed photograph behind an inset listing sheet. The sheet is opaque
  // to retain contrast with any property image the broker supplies.
  const inset = story ? storyInsets.side : 40
  const panelWidth = wide ? 666 : width - 2 * inset
  return (
    <Column
      style={{
        ...root,
        position: 'relative',
        justifyContent: 'space-between',
        padding: story ? storyPadding : inset,
      }}
    >
      <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0 }}>
        <Photo src={cover} width={width} height={height} />
      </div>
      <Row
        style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
      >
        <div
          style={{ display: 'flex', background: 'white', padding: '10px 13px' }}
        >
          <Logo src={blackLogo} size={wide ? 69 : story ? 101 : 85} />
        </div>
        <span
          style={{
            background: 'white',
            color: '#111',
            padding: '10px 17px',
            fontSize: detailSize(21, 26),
            fontWeight: 700,
          }}
        >
          {label}
        </span>
      </Row>
      <Column
        style={{
          width: panelWidth,
          background: '#fff',
          padding: wide ? 25 : story ? 42 : 36,
          gap: wide ? 10 : story ? 22 : 17,
        }}
      >
        <Row
          style={{
            justifyContent: 'space-between',
            fontSize: detailSize(17, 23),
            color: '#555',
          }}
        >
          <span>{reference}</span>
          <span>{desc}</span>
        </Row>
        <CardTitle text={title} size={titleSize(wide ? 49 : 75)} />
        {place && (
          <span style={{ fontSize: detailSize(23, 32), color: '#444' }}>
            {place}
          </span>
        )}
        <Row
          style={{
            borderTop: '1px solid #aaa',
            paddingTop: wide ? 12 : 17,
            justifyContent: 'space-between',
            gap: 20,
            alignItems: 'flex-end',
          }}
        >
          <Column style={{ gap: 4, ...(story && { maxWidth: '68%' }) }}>
            <span style={{ fontSize: wide ? 31 : 46, fontWeight: 700 }}>
              {rate}
            </span>
            {assumptions && (
              <span style={{ fontSize: detailSize(16, 21), color: '#555' }}>
                {assumptions}
              </span>
            )}
            <Specs values={specs} scale={detailSize(21, 28)} />
            <span style={{ fontSize: detailSize(17, 22), color: '#555' }}>
              {views}
            </span>
          </Column>
          {rates}
        </Row>
        {(credit || footer) && (
          <span style={{ fontSize: detailSize(16, 21), color: '#555' }}>
            {[credit, footer].filter(Boolean).join('   /   ')}
          </span>
        )}
      </Column>
    </Column>
  )
}
