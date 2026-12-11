/* eslint-disable @next/next/no-img-element -- ImageResponse embeds image bytes on the server. */
import type { CSSProperties, ReactNode } from 'react'
import type { Agency, Property, Theme } from '@/lib/server/types'
import {
  cardRateLabel,
  emiAssumptionsLabel,
  viewCountLabel,
} from '@/lib/presentation'

export const dimensions = {
  landscape: { width: 1200, height: 630 },
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
} as const
export type CardFormat = keyof typeof dimensions

type CardProps = {
  property: Property
  agency: Agency | null
  theme: Theme
  format: CardFormat
  cover: string | null
  registrationQr: string | null
  ratesQr: string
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
  registration,
  rates,
}: {
  src: string | null
  width: number
  height: number
  registration?: ReactNode
  rates?: ReactNode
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
      {src ? (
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
      {registration && (
        <div
          style={{
            display: 'flex',
            position: 'absolute',
            bottom: 16,
            left: 16,
          }}
        >
          {registration}
        </div>
      )}
      {rates && (
        <div
          style={{ display: 'flex', position: 'absolute', top: 16, right: 16 }}
        >
          {rates}
        </div>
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
function Registration({
  src,
  projectNumber,
  agentNumber,
  host,
  wide,
}: {
  src: string
  projectNumber: string
  agentNumber: string
  host: string
  wide: boolean
}) {
  const size = wide ? 156 : 180
  return (
    <Row
      style={{
        background: '#fff',
        color: '#101010',
        paddingRight: 16,
        flexShrink: 0,
      }}
    >
      <img src={src} alt="" width={size} height={size} />
      <Column
        style={{
          maxWidth: wide ? 267 : 345,
          gap: 4,
          fontSize: wide ? 19 : 23,
          wordBreak: 'break-word',
        }}
      >
        <span style={{ fontWeight: 700 }}>Project registration</span>
        {projectNumber && <span>{projectNumber}</span>}
        {agentNumber && <span>Agent RERA {agentNumber}</span>}
        {host && <span>{host}</span>}
      </Column>
    </Row>
  )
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
function RatesCode({ src, wide }: { src: string; wide: boolean }) {
  const size = wide ? 144 : 170
  return (
    <Column
      style={{
        width: size,
        flexShrink: 0,
        background: '#fff',
        alignItems: 'center',
      }}
    >
      <img src={src} alt="" width={size} height={size} />
      <span
        style={{
          fontSize: wide ? 21 : 25,
          color: '#111',
          fontWeight: 700,
          paddingBottom: 8,
        }}
      >
        Explore Rates
      </span>
    </Column>
  )
}

export function CardLayout({
  property: p,
  agency,
  theme,
  format,
  cover,
  registrationQr,
  ratesQr,
  blackLogo,
  whiteLogo,
}: CardProps) {
  const { width, height } = dimensions[format]
  const wide = format === 'landscape'
  const square = format === 'square'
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
  const rates = <RatesCode src={ratesQr} wide={wide} />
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
  const registration = registrationQr ? (
    <Registration
      src={registrationQr}
      projectNumber={p.reraNumber}
      agentNumber={agency?.agentReraNumber || ''}
      host={host}
      wide={wide}
    />
  ) : null
  const footer = registration
    ? ''
    : [rera, agentRera, host].filter(Boolean).join('   /   ')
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
    background: '#fff',
    color: '#101010',
  }

  if (theme === 'signature') {
    const imageWidth = wide ? 632 : width
    const imageHeight = wide ? height : square ? 475 : 655
    return (
      <div
        style={{
          ...root,
          display: 'flex',
          flexDirection: wide ? 'row' : 'column',
          background: '#141414',
          color: '#fff',
        }}
      >
        <Photo
          src={cover}
          width={imageWidth}
          height={imageHeight}
          registration={registration}
          rates={rates}
        />
        <Column
          style={{
            width: wide ? width - imageWidth : width,
            height: wide ? height : height - imageHeight,
            padding: wide ? '33px 37px' : '40px 48px',
            justifyContent: 'space-between',
          }}
        >
          <Row style={{ justifyContent: 'space-between' }}>
            <Logo src={whiteLogo} size={wide ? 76 : 87} />
            <span style={{ fontSize: 22, color: '#ddd' }}>{label}</span>
          </Row>
          <Column style={{ gap: wide ? 9 : 12 }}>
            <CardTitle text={title} size={titleSize(wide ? 53 : 76)} />
            {place && (
              <span style={{ fontSize: wide ? 25 : 32, color: '#ddd' }}>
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
              <span style={{ fontSize: wide ? 17 : 22, color: '#ccc' }}>
                {assumptions}
              </span>
            )}
            <Specs values={specs} dark scale={wide ? 23 : 31} />
            {!!desc && (
              <span style={{ fontSize: wide ? 21 : 27, color: '#ddd' }}>
                {desc}
              </span>
            )}
            {!!credit && (
              <span style={{ fontSize: wide ? 18 : 23, color: '#ccc' }}>
                {credit}
              </span>
            )}
          </Column>
          <Column
            style={{ borderTop: '1px solid #666', paddingTop: 13, gap: 7 }}
          >
            <Row style={{ justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: wide ? 17 : 22, color: '#ddd' }}>
                {reference}
              </span>
              <span style={{ fontSize: wide ? 18 : 23, color: '#ddd' }}>
                {views}
              </span>
            </Row>
            {footer && (
              <span style={{ fontSize: wide ? 16 : 21, color: '#ccc' }}>
                {footer}
              </span>
            )}
          </Column>
        </Column>
      </div>
    )
  }

  if (theme === 'editorial') {
    const border = wide ? 32 : 42
    const imageHeight = wide ? 237 : square ? 440 : 600
    return (
      <Column
        style={{
          ...root,
          padding: border,
          justifyContent: 'space-between',
          background: '#f6f6f6',
        }}
      >
        <Row style={{ justifyContent: 'space-between' }}>
          <Logo src={blackLogo} size={wide ? 64 : 88} />
          <Column style={{ alignItems: 'flex-end', gap: 4 }}>
            <span style={{ fontWeight: 700, fontSize: wide ? 22 : 27 }}>
              {label}
            </span>
            <span style={{ fontSize: wide ? 17 : 23, color: '#555' }}>
              {reference}
            </span>
          </Column>
        </Row>
        <CardTitle
          text={title}
          size={titleSize(wide ? 55 : square ? 64 : 78)}
        />
        <Photo
          src={cover}
          width={width - 2 * border}
          height={imageHeight}
          registration={registration}
          rates={rates}
        />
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
            <Specs values={specs} scale={wide ? 23 : 31} />
            {credit && (
              <span style={{ fontSize: wide ? 18 : 23, color: '#555' }}>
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
              <span style={{ fontSize: wide ? 17 : 22, color: '#555' }}>
                {assumptions}
              </span>
            )}
            <span style={{ fontSize: wide ? 20 : 26, color: '#444' }}>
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
            style={{ maxWidth: '70%', fontSize: wide ? 16 : 20, color: '#555' }}
          >
            {footer}
          </span>
          <span style={{ fontSize: wide ? 18 : 23, color: '#555' }}>
            {views}
          </span>
        </Row>
      </Column>
    )
  }

  // A full-bleed photograph behind an inset listing sheet. The sheet is opaque
  // to retain contrast with any property image the broker supplies.
  const panelWidth = wide ? 666 : width - 80
  return (
    <Column
      style={{
        ...root,
        position: 'relative',
        justifyContent: 'space-between',
        padding: 40,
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
          <Logo src={blackLogo} size={wide ? 69 : 85} />
        </div>
        {registration || (
          <span
            style={{
              background: 'white',
              color: '#111',
              padding: '10px 17px',
              fontSize: wide ? 21 : 26,
              fontWeight: 700,
            }}
          >
            {label}
          </span>
        )}
      </Row>
      <Column
        style={{
          width: panelWidth,
          background: '#fff',
          padding: wide ? 25 : 36,
          gap: wide ? 10 : 17,
        }}
      >
        <Row
          style={{
            justifyContent: 'space-between',
            fontSize: wide ? 17 : 23,
            color: '#555',
          }}
        >
          <span>{reference}</span>
          <span>
            {[registration ? label : '', desc].filter(Boolean).join('  /  ')}
          </span>
        </Row>
        <CardTitle text={title} size={titleSize(wide ? 49 : 75)} />
        {place && (
          <span style={{ fontSize: wide ? 23 : 32, color: '#444' }}>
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
          <Column style={{ gap: 4 }}>
            <span style={{ fontSize: wide ? 31 : 46, fontWeight: 700 }}>
              {rate}
            </span>
            {assumptions && (
              <span style={{ fontSize: wide ? 16 : 21, color: '#555' }}>
                {assumptions}
              </span>
            )}
            <Specs values={specs} scale={wide ? 21 : 28} />
            <span style={{ fontSize: wide ? 17 : 22, color: '#555' }}>
              {views}
            </span>
          </Column>
          {rates}
        </Row>
        {(credit || footer) && (
          <span style={{ fontSize: wide ? 16 : 21, color: '#555' }}>
            {[credit, footer].filter(Boolean).join('   /   ')}
          </span>
        )}
      </Column>
    </Column>
  )
}
