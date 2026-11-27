import { NextRequest } from 'next/server'

import {
  ADMIN_SESSION_COOKIE,
  clearAdminLoginFailures,
  createAdminSessionCookie,
  getAdminLoginThrottle,
  recordAdminLoginFailure,
  verifyAdminCredentials,
} from '@/lib/adminAuth'
import {
  ADMIN_SESSION_MAX_AGE_SECONDS,
  getAdminRequestIp,
  isTrustedAdminMutation,
} from '@/lib/adminSecurity'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function POST(request: NextRequest) {
  if (!isTrustedAdminMutation(request)) {
    return new Response('Forbidden', { status: 403 })
  }

  const formData = await request.formData()
  const email = String(formData.get('email') || '')
  const password = String(formData.get('password') || '')
  const ipAddress = getAdminRequestIp(request)
  const retryAfter = await getAdminLoginThrottle(email, ipAddress)

  if (retryAfter > 0) {
    return new Response('Too many login attempts. Try again later.', {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    })
  }

  const admin = await verifyAdminCredentials(email, password)

  if (!admin) {
    await recordAdminLoginFailure(email, ipAddress)
    return redirectToPath('/auth/login?error=invalid')
  }

  await clearAdminLoginFailures(email)

  const response = redirectToPath('/dashboard/index?login=success')

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: createAdminSessionCookie(admin),
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
    priority: 'high',
  })

  return response
}
