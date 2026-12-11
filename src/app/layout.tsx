import type { Metadata, Viewport } from 'next'
import { siteOrigin } from '@/lib/site'
import { isPublicPreview } from '@/lib/server/validation'
import './globals.css'
import './responsive.css'
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: 'Property Pe — Explore homes',
    template: '%s · Property Pe',
  },
  description: isPublicPreview()
    ? 'Explore sample properties, compare rates and share a property card.'
    : 'Browse a broker’s property collection, save a property card or request a visit.',
  ...(isPublicPreview() && { robots: { index: false, follow: false } }),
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
