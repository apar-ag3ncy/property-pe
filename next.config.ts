import type { NextConfig } from 'next'
import { coverWidths, thumbnailWidths } from './src/lib/photo-preview'

const config: NextConfig = {
  devIndicators: false,
  htmlLimitedBots: /.*/,
  outputFileTracingIncludes: {
    '/api/*': ['./public/homes/*.jpg'],
    '/api/cards/**': [
      './public/brand/*.woff',
      './public/brand/logo*.png',
      './public/homes/**/*',
    ],
  },
  images: {
    imageSizes: thumbnailWidths.map(Number),
    deviceSizes: coverWidths.map(Number),
    localPatterns: [
      { pathname: '/homes/**', search: '' },
      { pathname: '/brand/**', search: '' },
    ],
  },
  poweredByHeader: false,
  experimental: { cpus: 2 },
}
export default config
