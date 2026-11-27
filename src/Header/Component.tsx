import { HeaderClient } from './Component.client'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { USER_SESSION_COOKIE, parseUserSessionCookie } from '@/lib/adminAuth'
import { cookies } from 'next/headers'
import React from 'react'

export async function Header() {
  const headerData = await getCachedGlobal('header', 1)()
  const cookieStore = await cookies()
  const user = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  return <HeaderClient data={headerData} user={user} />
}
