import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getCurrentBuyingGoldRates } from '@/lib/buyingGoldRates'

import { AdminShell } from '../../../components/AdminShell'
import { RateForm } from '../../../rates/RateForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Buying Gold Rate | Attica Gold Company',
}

export default async function BuyingGoldRatesPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const rates = await getCurrentBuyingGoldRates()

  return (
    <AdminShell title="Buying Gold Rate">
      <RateForm
        apiEndpoint="/api/buying/gold/rates"
        initialRates={rates}
        successDescription="Buying gold rates updated."
        title="Buying Gold Rate"
      />
    </AdminShell>
  )
}
