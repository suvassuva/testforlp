import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

import { AdminShell } from '../../components/AdminShell'
import { GoldCategoriesDatatable, type GoldCategoryRow } from './GoldCategoriesDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Gold Categories | Attica Gold Company',
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type GoldCategoryStats = {
  total: number
}

export default async function GoldCategoriesIndexPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const [categories, stats] = await Promise.all([getGoldCategories(), getGoldCategoryStats()])

  return (
    <AdminShell title="Gold Categories">
      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <SummaryCard label="Total Categories" value={stats.total} />
      </div>

      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Gold Categories Datatable</h1>
        </div>
        <GoldCategoriesDatatable
          permissions={session.permissions}
          role={session.role}
          rows={categories}
        />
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

async function getGoldCategoryStats(): Promise<GoldCategoryStats> {
  await ensureGoldCategoriesTable()

  const result = await pool.query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM public.goldcategories`)
  const stats = result.rows[0]

  return {
    total: Number.parseInt(stats?.total || '0', 10),
  }
}

async function getGoldCategories(): Promise<GoldCategoryRow[]> {
  await ensureGoldCategoriesTable()

  const result = await pool.query<GoldCategoryRow>(
    `SELECT
       id,
       name,
       COALESCE(icon, '') AS icon
     FROM public.goldcategories
     ORDER BY id ASC`,
  )

  return result.rows
}

async function ensureGoldCategoriesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.goldcategories (
      id serial PRIMARY KEY,
      name varchar NOT NULL UNIQUE,
      icon varchar
    );

    INSERT INTO public.goldcategories (name, icon)
    VALUES
      ('Gold Jewellery', 'lucide lucide-gem h-4 w-4'),
      ('Gold Coins', 'coins'),
      ('Gold Bars', 'bar')
    ON CONFLICT (name) DO NOTHING;
  `)
}
