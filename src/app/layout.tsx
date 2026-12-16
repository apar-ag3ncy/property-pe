import type { Metadata, Viewport } from 'next'
import { siteOrigin } from '@/lib/site'
import { isPublicPreview } from '@/lib/server/validation'
import { AppMotion } from '@/components/ui/app-motion'
import { RouteMotion } from '@/components/ui/route-motion'
import { CloudflareAnalytics } from '@/components/public/cloudflare-analytics'
import 'lenis/dist/lenis.css'
import './globals.css'
import './responsive.css'
import '@/components/ui/actions.css'
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: {
    default: 'Property Pe — Explore homes',
    template: '%s · Property Pe',
  },
  description: isPublicPreview()
    ? 'Explore sample properties, compare rates and share a property card.'
    : 'Browse an agent’s property collection, save a property card or request a visit.',
  ...(isPublicPreview() && { robots: { index: false, follow: false } }),
  icons: {
    icon: { url: '/brand/property-pe-tab.png', sizes: '64x64', type: 'image/png' },
    apple: '/brand/property-pe-black.png',
  },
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
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        <AppMotion />
        <div className="phone-canvas">{children}</div>
        <RouteMotion />
        {process.env.VERCEL_ENV === 'production' && <CloudflareAnalytics />}
      </body>
    </html>
  )
}
