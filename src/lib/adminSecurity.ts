import type { NextRequest } from 'next/server'

export const ADMIN_SESSION_MAX_AGE_SECONDS = 60 * 60 * 4

export function getAdminRequestIp(request: NextRequest) {
  // Cloudflare sets CF-Connecting-IP and overwrites any client-supplied value.
  // The first X-Forwarded-For entry is client-controlled, so it is a last resort.
  return (
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() ||
    'unknown'
  )
}

export function isTrustedAdminMutation(request: NextRequest) {
  const fetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  const trustedOrigins = getTrustedOrigins(request)
  const origin = request.headers.get('origin')
  const source = origin && origin !== 'null' ? origin : request.headers.get('referer')

  if (source) {
    try {
      return trustedOrigins.has(new URL(source).origin)
    } catch {
      return false
    }
  }

  if (fetchSite === 'cross-site' || fetchSite === 'same-site') {
    return false
  }

  // Test clients and local scripts commonly omit browser origin headers. Production
  // browser mutations fail closed when neither Fetch Metadata nor origin is present.
  return process.env.NODE_ENV !== 'production' || fetchSite === 'same-origin'
}

function getTrustedOrigins(request: NextRequest) {
  const origins = new Set<string>()
  const configuredOrigin = process.env.NEXT_PUBLIC_SERVER_URL?.trim()

  if (configuredOrigin) {
    try {
      const configuredURL = new URL(configuredOrigin)
      origins.add(configuredURL.origin)

      // Treat only the canonical host's www/non-www twin as equivalent. Other
      // sibling subdomains remain untrusted.
      configuredURL.hostname = configuredURL.hostname.startsWith('www.')
        ? configuredURL.hostname.slice(4)
        : `www.${configuredURL.hostname}`
      origins.add(configuredURL.origin)
    } catch {
      // Invalid production configuration is rejected elsewhere during startup/build.
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add(request.nextUrl.origin)
  }

  return origins
}
