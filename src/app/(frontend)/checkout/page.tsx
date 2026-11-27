import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import { getUserProfile, parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'
import { getCheckoutBranches } from '@/lib/checkoutBranches'
import { CheckoutClient } from './CheckoutClient'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'

export const metadata: Metadata = {
  title: 'Checkout | Attica Gold Company',
  description:
    'Complete your Attica Gold Company cart checkout and select a branch pickup location.',
  robots: NOINDEX_FOLLOW_ROBOTS,
}

export default async function CheckoutPage() {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)
  const [profile, branches] = await Promise.all([
    session ? getUserProfile(session.id) : null,
    getCheckoutBranches(),
  ])

  return (
    <CheckoutClient
      branches={branches}
      initialProfile={
        profile
          ? {
              address: profile.address ?? '',
              email: profile.email,
              name: profile.name ?? '',
              phone: profile.phone ?? '',
            }
          : null
      }
      isLoggedIn={Boolean(session)}
    />
  )
}
