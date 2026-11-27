import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { isPathOrChild, routePermissionForPath } from './lib/adminPermissions'
import { isTrustedAdminMutation } from './lib/adminSecurity'
import { getAdminSessionSecret } from './lib/adminSessionSecret'

const ADMIN_SESSION_COOKIE = 'attica_admin_session'

// The WordPress site served every page with a trailing slash. To keep indexed
// URLs identical after the migration, frontend pages are canonicalized to the
// trailing-slash form here, while API, custom-dashboard, and asset requests are
// left untouched (see skipTrailingSlashRedirect in next.config.ts).
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const permission = routePermissionForPath(pathname)
  const isUnsafeMethod =
    request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS'
  const isAdminApiMutation =
    pathname.startsWith('/api/admin') || Boolean(permission && pathname.startsWith('/api/'))

  // KYC documents used to be written under public/ekyc. They are now served
  // only through the admin-only /api/orders/kyc route; never expose the old path.
  if (isPathOrChild(pathname.toLowerCase(), '/ekyc')) {
    return new NextResponse('Not Found', { status: 404 })
  }

  if (
    isPathOrChild(pathname, '/api/users') ||
    isPathOrChild(pathname, '/api/graphql') ||
    isPathOrChild(pathname, '/api/graphql-playground')
  ) {
    return new NextResponse('Not Found', { status: 404 })
  }

  if (isPathOrChild(pathname, '/api/access')) {
    return new NextResponse('Not Found', { status: 404 })
  }

  // The site renders CMS content server-side; nothing in the browser needs to
  // page through the REST API in bulk. Cap it to stop scraping and heavy queries.
  if (isPayloadCmsWritePath(pathname) && exceedsPublicApiLimits(request.nextUrl.searchParams)) {
    return NextResponse.json({ message: 'limit must be 1-50 and depth 0-2' }, { status: 400 })
  }

  if (isUnsafeMethod && isPayloadCmsWritePath(pathname)) {
    return new NextResponse('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'GET, HEAD, OPTIONS' },
    })
  }

  if (isUnsafeMethod && isAdminApiMutation && !isTrustedAdminMutation(request)) {
    return withAdminSecurityHeaders(new NextResponse('Forbidden', { status: 403 }))
  }

  if (permission) {
    const session = await parseAdminSessionCookie(
      request.cookies.get(ADMIN_SESSION_COOKIE)?.value,
    )

    if (!session) {
      if (pathname.startsWith('/api/')) {
        return withAdminSecurityHeaders(
          NextResponse.json({ message: 'Unauthorized' }, { status: 401 }),
        )
      }

      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/auth/login'
      loginUrl.search = ''

      return withAdminSecurityHeaders(NextResponse.redirect(loginUrl))
    }

    const hasPermission = hasPermissionForPath(session, pathname, permission)

    if (!hasPermission) {
      if (pathname.startsWith('/api/')) {
        return withAdminSecurityHeaders(
          NextResponse.json({ message: 'Forbidden' }, { status: 403 }),
        )
      }

      return withAdminSecurityHeaders(new NextResponse('Forbidden', { status: 403 }))
    }
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return permission ? withAdminSecurityHeaders(NextResponse.next()) : NextResponse.next()
  }

  if (pathname.startsWith('/api/')) {
    return permission ? withAdminSecurityHeaders(NextResponse.next()) : NextResponse.next()
  }

  if (pathname === '/' || pathname.endsWith('/') || /\.[^/]+$/.test(pathname)) {
    return permission ? withAdminSecurityHeaders(NextResponse.next()) : NextResponse.next()
  }

  // A plain URL is used on purpose: NextURL normalizes the trailing slash
  // right back off, which would redirect the request to itself.
  const url = new URL(request.url)
  url.pathname = `${pathname}/`

  const response = NextResponse.redirect(url, 308)
  return permission ? withAdminSecurityHeaders(response) : response
}

export const config = {
  matcher: ['/((?!admin|next|_next|_vercel).*)'],
}

type MiddlewareAdminSession = {
  id: number
  permissions: string[]
  role: string
}

function hasPermissionForPath(
  session: MiddlewareAdminSession,
  pathname: string,
  permission: string,
) {
  if (session.role === 'super_admin' || session.id === 1 || session.permissions.includes(permission)) {
    return true
  }

  const apiGroups: Array<{ path: string; permissions: string[] }> = [
    {
      path: '/api/goldcategories',
      permissions: [
        'goldcategories_index',
        'goldcategories_add',
        'goldcategories_edit',
        'goldcategories_delete',
      ],
    },
    {
      path: '/api/product',
      permissions: [
        'product_index',
        'product_create',
        'product_edit',
        'product_delete',
        'product_status',
      ],
    },
    { path: '/api/rates', permissions: ['rates_buying', 'rates_selling'] },
    { path: '/api/buying/gold/rates', permissions: ['rates_buying'] },
    {
      path: '/api/branches',
      permissions: [
        'branches_index',
        'branches_add',
        'branches_edit',
        'branches_delete',
        'branches_status',
      ],
    },
    {
      path: '/api/enquiry',
      permissions: [
        'forms_filter',
        'forms_branch',
        'forms_contact',
        'forms_home',
        'forms_landing',
        'forms_ads',
        'forms_blog',
        'forms_service',
        'forms_about',
      ],
    },
    {
      path: '/api/orders',
      permissions: ['orders_pending', 'orders_delivered', 'orders_rejected'],
    },
  ]
  const group = apiGroups.find(({ path }) => isPathOrChild(pathname, path))

  return Boolean(
    group?.permissions.some((groupPermission) => session.permissions.includes(groupPermission)),
  )
}

async function parseAdminSessionCookie(value?: string): Promise<MiddlewareAdminSession | null> {
  if (!value) {
    return null
  }

  const [encodedPayload, signature] = value.split('.')

  if (!encodedPayload || !signature) {
    return null
  }

  const expectedSignature = await sign(`admin:${encodedPayload}`)

  if (signature !== expectedSignature) {
    return null
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as {
      exp?: number
      id?: number
      kind?: unknown
      permissions?: unknown
      role?: unknown
    }

    if (
      payload.kind !== 'admin' ||
      !payload.id ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null
    }

    return {
      id: payload.id,
      permissions: Array.isArray(payload.permissions)
        ? payload.permissions.map(String)
        : [],
      role:
        payload.id === 1 || payload.role === 'super_admin'
          ? 'super_admin'
          : 'custom',
    }
  } catch {
    return null
  }
}

async function sign(value: string) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(getAdminSessionSecret()),
    { hash: 'SHA-256', name: 'HMAC' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value))

  return base64UrlEncode(new Uint8Array(signature))
}

function base64UrlEncode(bytes: Uint8Array) {
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function base64UrlDecode(value: string) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))

  return new TextDecoder().decode(bytes)
}

function withAdminSecurityHeaders(response: NextResponse) {
  response.headers.set('Cache-Control', 'private, no-store, max-age=0')
  response.headers.set(
    'Content-Security-Policy',
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  )
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  response.headers.set('Referrer-Policy', 'no-referrer')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return response
}

function isPayloadCmsWritePath(pathname: string) {
  return [
    '/api/pages',
    '/api/posts',
    '/api/media',
    '/api/categories',
    '/api/faq-sets',
    '/api/redirects',
    '/api/search',
    '/api/forms',
    '/api/form-submissions',
    '/api/globals',
    '/api/payload-preferences',
    '/api/payload-locked-documents',
    '/api/jobs',
  ].some((path) => isPathOrChild(pathname, path))
}

function exceedsPublicApiLimits(params: URLSearchParams) {
  const limit = params.get('limit')
  const depth = params.get('depth')

  if (params.has('pagination') && params.get('pagination') !== 'true') return true
  if (limit !== null && !/^([1-9]|[1-4]\d|50)$/.test(limit)) return true
  if (depth !== null && !/^[0-2]$/.test(depth)) return true

  return false
}
