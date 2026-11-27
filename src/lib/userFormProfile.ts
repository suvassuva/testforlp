import { cookies } from 'next/headers'

import { getUserProfile, parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'

export type UserFormProfile = {
  name: string
  phone: string
}

export async function getUserFormProfile(): Promise<UserFormProfile | null> {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    return null
  }

  const profile = await getUserProfile(session.id)

  if (!profile) {
    return null
  }

  return {
    name: profile.name ?? '',
    phone: profile.phone ?? '',
  }
}
