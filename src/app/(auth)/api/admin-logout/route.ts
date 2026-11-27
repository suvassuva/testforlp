import { ADMIN_SESSION_COOKIE } from '@/lib/adminAuth'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function POST() {
  const response = redirectToPath('/auth/login?logout=success')

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
    priority: 'high',
  })

  return response
}
