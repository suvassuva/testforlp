import { NextRequest } from 'next/server'

import {
  createUserSessionCookie,
  USER_SESSION_COOKIE,
  verifyUserCredentials,
} from '@/lib/adminAuth'
import { isSafeRelativePath, redirectToPath } from '@/utilities/redirectToPath'

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const email = String(formData.get('email') || '')
  const password = String(formData.get('password') || '')
  const redirect = getSafeRedirect(String(formData.get('redirect') || ''))

  const user = await verifyUserCredentials(email.trim().toLowerCase(), password)

  if (!user) {
    const loginUrl = redirect
      ? `/login?error=invalid&redirect=${encodeURIComponent(redirect)}`
      : '/login?error=invalid'

    return redirectToPath(loginUrl)
  }

  const response = redirectToPath(withLoginSuccessParam(redirect || '/'))

  response.cookies.set({
    name: USER_SESSION_COOKIE,
    value: createUserSessionCookie(user),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  })

  return response
}

function getSafeRedirect(value: string) {
  if (!value || !isSafeRelativePath(value)) return ''
  return value
}

function withLoginSuccessParam(path: string) {
  const [pathWithQuery, hash = ''] = path.split('#')
  const [pathname, query = ''] = pathWithQuery.split('?')
  const params = new URLSearchParams(query)
  params.set('login', 'success')

  return `${pathname}?${params.toString()}${hash ? `#${hash}` : ''}`
}
