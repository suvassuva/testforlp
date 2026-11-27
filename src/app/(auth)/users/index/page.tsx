import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

import { AdminShell } from '../../components/AdminShell'
import { UsersDatatable, type UserRow } from './UsersDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Users | Attica Gold Company',
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type UserStats = {
  completedProfiles: number
  total: number
  withPhone: number
}

export default async function UsersIndexPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const [users, stats] = await Promise.all([getUsers(), getUserStats()])

  return (
    <AdminShell title="Users">
      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <SummaryCard label="Total Users" value={stats.total} />
        <SummaryCard label="Phone Added" value={stats.withPhone} />
        <SummaryCard label="Profiles Complete" value={stats.completedProfiles} />
      </div>

      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Users Datatable</h1>
        </div>
        <UsersDatatable rows={users} />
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

async function getUserStats(): Promise<UserStats> {
  const result = await pool.query<{ completed_profiles: string; total: string; with_phone: string }>(
    `SELECT
       COUNT(*)::text AS total,
       COUNT(*) FILTER (WHERE NULLIF(trim(COALESCE(phone, '')), '') IS NOT NULL)::text AS with_phone,
       COUNT(*) FILTER (
         WHERE NULLIF(trim(COALESCE(phone, '')), '') IS NOT NULL
           AND NULLIF(trim(COALESCE(image, '')), '') IS NOT NULL
           AND NULLIF(trim(COALESCE(address, '')), '') IS NOT NULL
       )::text AS completed_profiles
     FROM public.users`,
  )
  const stats = result.rows[0]

  return {
    completedProfiles: Number.parseInt(stats?.completed_profiles || '0', 10),
    total: Number.parseInt(stats?.total || '0', 10),
    withPhone: Number.parseInt(stats?.with_phone || '0', 10),
  }
}

async function getUsers(): Promise<UserRow[]> {
  const result = await pool.query<UserRow>(
    `SELECT
       id,
       COALESCE(name, '') AS name,
       email,
       COALESCE(phone, '') AS phone,
       COALESCE(image, '') AS image,
       COALESCE(address, '') AS address,
       to_char(created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
       to_char(updated_at, 'YYYY-MM-DD HH24:MI:SS') AS updated_at
     FROM public.users
     ORDER BY id ASC`,
  )

  return result.rows
}
