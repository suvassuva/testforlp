import { cookies } from 'next/headers'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { readKycDocument } from '@/lib/kycStorage'

export const dynamic = 'force-dynamic'

const orderPermissions = ['orders_pending', 'orders_delivered', 'orders_rejected']

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
  const allowed =
    session &&
    (session.role === 'super_admin' ||
      session.permissions?.some((permission) => orderPermissions.includes(permission)))

  if (!allowed) {
    return new Response('Not found', { status: 404 })
  }

  const { file } = await params
  const document = await readKycDocument(decodeURIComponent(file))

  if (!document) {
    return new Response('Not found', { status: 404 })
  }

  return new Response(new Uint8Array(document.bytes), {
    headers: {
      'Cache-Control': 'private, no-store, max-age=0',
      'Content-Disposition': 'inline',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Content-Type': document.mime,
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}
