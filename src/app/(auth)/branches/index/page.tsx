import type { Metadata } from 'next'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

import { AdminShell } from '../../components/AdminShell'
import { BranchesDatatable, type BranchRow } from './BranchesDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Branches | Attica Gold Company',
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export default async function BranchesIndexPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const branches = await getBranches()
  const stats = await getBranchStats()

  return (
    <AdminShell title="Branches">
      <div className="mb-5 grid gap-4 md:grid-cols-3">
        <SummaryCard label="Total Branches" value={stats.total} />
        <SummaryCard label="Active Branches" value={stats.active} />
        <SummaryCard label="Inactive Branches" value={stats.inactive} />
      </div>
      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Button Datatable</h1>
        </div>
        <BranchesDatatable permissions={session.permissions} role={session.role} rows={branches} />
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

async function getBranchStats() {
  const result = await pool.query<{ active: string; inactive: string; total: string }>(
    `SELECT
       COUNT(*)::text AS total,
       COUNT(*) FILTER (WHERE status = 1)::text AS active,
       COUNT(*) FILTER (WHERE status <> 1)::text AS inactive
     FROM public.branches`,
  )
  const stats = result.rows[0]

  return {
    active: Number.parseInt(stats?.active || '0', 10),
    inactive: Number.parseInt(stats?.inactive || '0', 10),
    total: Number.parseInt(stats?.total || '0', 10),
  }
}

async function getBranches(): Promise<BranchRow[]> {
  const result = await pool.query<BranchRow>(
    `SELECT DISTINCT ON (branch_id)
       id,
       branch_id,
       COALESCE(image, lower(trim(branch_id::text)) || '.webp') AS image,
       COALESCE(branch_name, '') AS branch_name,
       COALESCE(branch_slug, '') AS branch_slug,
       COALESCE("meta-title", '') AS meta_title,
       COALESCE("meta-keyword", '') AS meta_keyword,
       COALESCE("meta-description", '') AS meta_description,
       addressline,
       area,
       city,
       state,
       pincode,
       COALESCE(timings, '') AS timings,
       COALESCE(latitude, '') AS latitude,
       COALESCE(longitude, '') AS longitude,
       COALESCE(url, '') AS url,
       status
     FROM public.branches
     ORDER BY branch_id ASC, id ASC`,
  )

  const rows = await Promise.all(
    result.rows.map(async (row) => ({
      ...row,
      image_version: await getBranchImageVersion(row.image),
    })),
  )

  return rows.sort((first, second) => first.id - second.id)
}

async function getBranchImageVersion(filename: string) {
  if (!filename || path.basename(filename) !== filename) return undefined

  try {
    const imagePath = path.join(process.cwd(), 'public', 'images', 'branches', filename)
    return Math.trunc((await stat(imagePath)).mtimeMs)
  } catch {
    return undefined
  }
}
