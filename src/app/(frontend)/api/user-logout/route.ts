import { USER_SESSION_COOKIE } from '@/lib/adminAuth'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function POST() {
  const response = redirectToPath('/login?logout=success')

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
