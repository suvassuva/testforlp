import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'

import { ADMIN_SESSION_COOKIE, changeAdminPassword, parseAdminSessionCookie } from '@/lib/adminAuth'
import { isTrustedAdminMutation } from '@/lib/adminSecurity'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function POST(request: NextRequest) {
  if (!isTrustedAdminMutation(request)) {
    return new Response('Forbidden', { status: 403 })
  }

  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return redirectToPath('/auth/login')
  }

  const formData = await request.formData()
  const newPassword = String(formData.get('newPassword') || '')
  const confirmPassword = String(formData.get('confirmPassword') || '')

  if (newPassword !== confirmPassword) {
    return redirectToPath('/admin/change-password?status=mismatch')
  }

  const result = await changeAdminPassword({
    adminId: session.id,
    currentPassword: String(formData.get('currentPassword') || ''),
    newPassword,
  })

  const status = 'error' in result ? result.error : 'saved'

  return redirectToPath(`/admin/change-password?status=${status}`)
}
