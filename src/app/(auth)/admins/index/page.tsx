import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getAdmins, getAdminStats } from '@/lib/admins'

import { AdminShell } from '../../components/AdminShell'
import { AdminsDatatable } from './AdminsDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Admins | Attica Gold Company',
}

export default async function AdminsIndexPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const [admins, stats] = await Promise.all([getAdmins(), getAdminStats()])

  return (
    <AdminShell title="Admins">
      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <SummaryCard label="Total Admins" value={stats.total} />
        <SummaryCard label="Phone Added" value={stats.withPhone} />
        <SummaryCard label="Images Added" value={stats.withImages} />
      </div>

      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Admins Datatable</h1>
        </div>
        <AdminsDatatable rows={admins} />
      </section>
    </AdminShell>
  )
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <section className="rounded bg-white px-5 py-4 shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
      <p className="text-sm font-semibold text-[#667085]">{label}</p>
      <p className="mt-2 text-3xl font-bold text-[#29364d]">{value}</p>
    </section>
  )
}
