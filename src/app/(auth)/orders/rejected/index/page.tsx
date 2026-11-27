import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getAdminOrdersByStatus } from '@/lib/orders'

import { AdminShell } from '../../../components/AdminShell'
import { OrdersDatatable } from '../../components/OrdersDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Rejected Orders | Attica Gold Company',
}

export default async function RejectedOrdersIndexPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const orders = await getAdminOrdersByStatus('rejected')

  return (
    <AdminShell title="Orders">
      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="flex flex-col gap-1 border-b border-[#dde3ea] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-base font-bold text-[#40516a]">Rejected Orders</h1>
          <p className="text-sm font-semibold text-[#667085]">{orders.length} rejected</p>
        </div>
        <OrdersDatatable currentStatus="rejected" rows={orders} />
      </section>
    </AdminShell>
  )
}
