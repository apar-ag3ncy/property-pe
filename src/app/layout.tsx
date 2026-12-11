import type { Metadata, Viewport } from 'next'
import { siteOrigin } from '@/lib/site'
import './globals.css'
import './responsive.css'
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: 'Property Pe — Explore homes',
    template: '%s · Property Pe',
  },
  description:
    'Browse a broker’s property collection, save a property card or request a visit.',
  icons: { icon: '/brand/logo.png' },
}
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
}
export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en-IN">
      <body>
        <div className="phone-canvas">{children}</div>
      </body>
    </html>
  )
}
