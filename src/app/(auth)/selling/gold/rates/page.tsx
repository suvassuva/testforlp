import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getCurrentGoldRates } from '@/lib/goldRates'

import { AdminShell } from '../../../components/AdminShell'
import { RateForm } from '../../../rates/RateForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Selling Gold Rate | Attica Gold Company',
}

export default async function SellingGoldRatesPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const rates = await getCurrentGoldRates()

  return (
    <AdminShell title="Selling Gold Rate">
      <RateForm
        initialRates={rates}
        successDescription="Selling gold rates and product prices updated."
        title="Selling Gold Rate"
      />
    </AdminShell>
  )
}
