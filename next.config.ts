import type { NextConfig } from 'next'

const config: NextConfig = {
  devIndicators: false,
  htmlLimitedBots: /.*/,
  outputFileTracingIncludes: {
    '/api/*': ['./public/homes/*.jpg'],
    '/api/cards/**': ['./public/brand/**/*', './public/homes/**/*'],
  },
  images: {
    localPatterns: [
      { pathname: '/homes/**', search: '' },
      { pathname: '/brand/**', search: '' },
    ],
  },
  poweredByHeader: false,
  experimental: { cpus: 2 },
}
export default config
