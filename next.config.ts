import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)
import { redirects } from './redirects'

const NEXT_PUBLIC_SERVER_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.__NEXT_PRIVATE_ORIGIN || 'http://localhost:3000'

const allowedDevOrigins = process.env.ALLOWED_DEV_ORIGINS?.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const adminSecurityHeaders = [
  { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'" },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
]

// Applied to every route. The CSP starts in Report-Only mode so the
// third-party tags (GTM, GA, Clarity, Meta Pixel, AiSensy, Turnstile) can be
// checked in the browser console before it is enforced.
const publicSecurityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(self), payment=(), usb=()',
  },
  {
    key: 'Content-Security-Policy-Report-Only',
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self'",
      "object-src 'none'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.google-analytics.com https://*.clarity.ms https://connect.facebook.net https://googleads.g.doubleclick.net https://www.googleadservices.com https://challenges.cloudflare.com https://*.cloudfront.net https://*.aisensy.com",
      "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.clarity.ms https://www.facebook.com https://*.doubleclick.net https://www.google.com https://*.aisensy.com https://challenges.cloudflare.com",
      "frame-src 'self' https://www.googletagmanager.com https://challenges.cloudflare.com https://www.youtube.com https://www.google.com https://*.aisensy.com https://td.doubleclick.net",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  // Lets the server build into a separate folder (NEXT_DIST_DIR=.next-new) while
  // the live site keeps serving the current .next, then swap them on restart.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  allowedDevOrigins,
  headers: async () => [
    {
      headers: publicSecurityHeaders,
      source: '/:path*',
    },
    {
      headers: adminSecurityHeaders,
      source: '/auth/:path*',
    },
    {
      headers: adminSecurityHeaders,
      source: '/admin/:path*',
    },
    {
      headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, must-revalidate' }],
      source: '/:path*.mp4',
    },
    {
      headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, must-revalidate' }],
      source: '/:path*.:ext(png|jpg|jpeg|webp|svg|ico|woff|woff2)',
    },
  ],
  // Temporarily required on Windows until Next.js fixes Turbopack Sass resolution.
  // See: https://github.com/vercel/next.js/issues/86431
  sassOptions: {
    loadPaths: ['./node_modules/@payloadcms/ui/dist/scss/'],
  },
  images: {
    imageSizes: [16, 32, 48, 64, 96, 128, 165, 190, 205, 256, 330, 384, 410, 470],
    localPatterns: [
      {
        pathname: '/api/media/file/**',
      },
      {
        pathname: '/api/branch-images/**',
      },
      {
        pathname: '/images/**',
      },
      {
        pathname: '/jewellary/**',
      },
      {
        pathname: '/products/**',
      },
      {
        pathname: '/api/product-images/**',
      },
      {
        pathname: '/ekyc/**',
      },
      {
        pathname: '/model.webp',
      },
      {
        pathname: '/attica_logo.png',
      },
      {
        pathname: '/award.svg',
      },
      {
        pathname: '/bangalore.png',
      },
      {
        pathname: '/chennai.png',
      },
      {
        pathname: '/hyderabad.png',
      },
      {
        pathname: '/amaravathi.png',
      },
      {
        pathname: '/pondicherry.png',
      },
    ],
    qualities: [75, 100],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'www.atticagoldcompany.com',
        pathname: '/wp-content/uploads/**',
      },
      ...[NEXT_PUBLIC_SERVER_URL /* 'https://example.com' */].map((item) => {
        const url = new URL(item)

        return {
          hostname: url.hostname,
          protocol: url.protocol.replace(':', '') as 'http' | 'https',
        }
      }),
    ],
  },
  poweredByHeader: false,
  rewrites: async () => [
    {
      source: '/wp-content/uploads/2025/12/dsda-1-1.png',
      destination: '/images/attica_gold_logo.png',
    },
  ],
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
  reactStrictMode: true,
  redirects,
  // Match the WordPress URL format (/slug/). The redirect itself is handled in
  // src/middleware.ts so API and custom-dashboard requests are not affected.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  turbopack: {
    root: path.resolve(dirname),
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: true })
