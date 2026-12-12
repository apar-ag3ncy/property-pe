/* eslint-disable @next/next/no-img-element -- ImageResponse embeds image bytes on the server. */
import type { CSSProperties, ReactNode } from 'react'
import type { Agency, Property, Theme } from '@/lib/server/types'
import {
  cardRateLabel,
  emiAssumptionsLabel,
  shareSizes,
  viewCountLabel,
} from '@/lib/presentation'

export const dimensions = {
  landscape: { width: 1200, height: 630 },
  ...shareSizes,
  square: { width: 1080, height: 1080 },
} as const
export type CardFormat = keyof typeof dimensions

export function signaturePhotoSize(format: CardFormat) {
  if (format === 'landscape')
    return { width: 632, height: dimensions[format].height }
  return {
    width: dimensions[format].width,
    height: format === 'square' ? 475 : format === 'story' ? 875 : 655,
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
  const title = trim(
    p.title || 'Untitled property',
    wide && theme === 'signature' ? 50 : 71,
  )
  const place = trim(
    [p.locality, p.city].filter(Boolean).join(', ') || p.state,
    59,
  )
  const specs = [
    p.configuration,
    p.carpetArea
      ? new Intl.NumberFormat('en-IN').format(p.carpetArea) + ' sq ft'
      : '',
  ].filter(Boolean)
  const rate = cardRateLabel(p).replace('₹', 'Rs. ')
  const assumptions =
    p.listingType === 'sale' &&
    p.priceDisplayType !== 'on-request' &&
    p.price != null &&
    p.price > 0
      ? emiAssumptionsLabel
      : ''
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
    const { width: imageWidth, height: imageHeight } =
      signaturePhotoSize(format)
    return (
      <div
        style={{
          ...root,
          display: 'flex',
          flexDirection: wide ? 'row' : 'column',
          background: cover === undefined ? 'transparent' : '#141414',
          color: '#fff',
        }}
      >
        <Photo src={cover} width={imageWidth} height={imageHeight} />
        <Column
          style={{
            width: wide ? width - imageWidth : width,
            height: wide ? height : height - imageHeight,
            padding: wide ? '33px 37px' : '40px 48px',
            ...(story && { paddingBottom: storyInsets.bottom }),
            justifyContent: 'space-between',
          }}
        >
          <Row style={{ justifyContent: 'space-between' }}>
            <Logo src={whiteLogo} size={wide ? 76 : story ? 101 : 87} />
            <span style={{ fontSize: story ? 30 : 22, color: '#ddd' }}>
              {label}
            </span>
          </Row>
          <Column style={{ gap: wide ? 9 : 12 }}>
            <CardTitle text={title} size={titleSize(wide ? 53 : 76)} />
            {place && (
              <span style={{ fontSize: detailSize(25, 32), color: '#ddd' }}>
                {place}
              </span>
            )}
          </Column>
          <Column
            style={{ gap: 9, borderTop: '1px solid #666', paddingTop: 17 }}
          >
            <span style={{ fontSize: wide ? 35 : 47, fontWeight: 700 }}>
              {rate}
            </span>
            {assumptions && (
              <span style={{ fontSize: detailSize(17, 22), color: '#ccc' }}>
                {assumptions}
              </span>
            )}
            <Specs values={specs} dark scale={detailSize(23, 31)} />
            {!!desc && (
              <span style={{ fontSize: detailSize(21, 27), color: '#ddd' }}>
                {desc}
              </span>
            )}
            {!!credit && (
              <span style={{ fontSize: detailSize(18, 23), color: '#ccc' }}>
                {credit}
              </span>
            )}
          </Column>
          <Column
            style={{ borderTop: '1px solid #666', paddingTop: 13, gap: 7 }}
          >
            <Row style={{ justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: detailSize(18, 23), color: '#ddd' }}>
                {[reference, views].filter(Boolean).join(' · ')}
              </span>
              {rates}
            </Row>
            {footer && (
              <span style={{ fontSize: detailSize(16, 21), color: '#ccc' }}>
                {footer}
              </span>
            )}
          </Column>
        </Column>
      </div>
    )
  }

  if (theme === 'editorial') {
    const border = wide ? 32 : story ? storyInsets.side : 42
    const imageHeight = wide ? 237 : square ? 440 : story ? 740 : 600
    return (
      <Column
        style={{
          ...root,
          padding: story ? storyPadding : border,
          justifyContent: 'space-between',
          background: '#f6f6f6',
        }}
      >
        <Row style={{ justifyContent: 'space-between' }}>
          <Logo src={blackLogo} size={wide ? 64 : story ? 101 : 88} />
          <Column style={{ alignItems: 'flex-end', gap: 4 }}>
            <span style={{ fontWeight: 700, fontSize: detailSize(22, 27) }}>
              {label}
            </span>
            <span style={{ fontSize: detailSize(17, 23), color: '#555' }}>
              {reference}
            </span>
          </Column>
        </Row>
        <CardTitle
          text={title}
          size={titleSize(wide ? 55 : square ? 64 : 78)}
        />
        <Photo src={cover} width={width - 2 * border} height={imageHeight} />
        <Row
          style={{
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 26,
          }}
        >
          <Column style={{ gap: 6, maxWidth: '44%' }}>
            <span style={{ fontSize: wide ? 28 : 37, fontWeight: 700 }}>
              {place}
            </span>
            <Specs values={specs} scale={detailSize(23, 31)} />
            {credit && (
              <span style={{ fontSize: detailSize(18, 23), color: '#555' }}>
                {credit}
              </span>
            )}
          </Column>
          <Column
            style={{
              alignItems: 'flex-end',
              maxWidth: '54%',
              textAlign: 'right',
              gap: 5,
            }}
          >
            <span style={{ fontWeight: 700, fontSize: wide ? 33 : 44 }}>
              {rate}
            </span>
            {assumptions && (
              <span style={{ fontSize: detailSize(17, 22), color: '#555' }}>
                {assumptions}
              </span>
            )}
            <span style={{ fontSize: detailSize(20, 26), color: '#444' }}>
              {desc}
            </span>
          </Column>
        </Row>
        <Row
          style={{
            justifyContent: 'space-between',
            borderTop: '1px solid #999',
            paddingTop: 13,
          }}
        >
          <span
            style={{
              maxWidth: '70%',
              fontSize: detailSize(16, 20),
              color: '#555',
            }}
          >
            {[views, footer].filter(Boolean).join(' · ')}
          </span>
          {rates}
        </Row>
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
