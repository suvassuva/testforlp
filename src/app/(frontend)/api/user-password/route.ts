import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'

import { changeUserPassword, parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    return redirectToPath('/login')
  }

  const formData = await request.formData()
  const currentPassword = String(formData.get('currentPassword') || '')
  const newPassword = String(formData.get('newPassword') || '')
  const confirmPassword = String(formData.get('confirmPassword') || '')

  if (newPassword !== confirmPassword) {
    return redirectToPath('/change-password?status=mismatch')
  }

  const result = await changeUserPassword({
    currentPassword,
    newPassword,
    userId: session.id,
  })

  if ('error' in result) {
    return redirectToPath(`/change-password?status=${result.error}`)
  }

  const response = redirectToPath('/login?password=changed')

  response.cookies.set({
    name: USER_SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })

  return response
}
