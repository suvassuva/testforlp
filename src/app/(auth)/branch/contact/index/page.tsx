import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

import { AdminShell } from '../../../components/AdminShell'
import { BranchContactsDatatable, type BranchContactRow } from './BranchContactsDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Forms Data | Attica Gold Company',
}

type BranchContactSearchParams = {
  fromDate?: string | string[]
  toDate?: string | string[]
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export default async function BranchContactIndexPage({
  searchParams,
}: {
  searchParams: Promise<BranchContactSearchParams>
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const params = await searchParams
  const today = getTodayDateValue()
  const fromDate = getDateParamValue(params.fromDate) || today
  const toDate = getDateParamValue(params.toDate) || today
  const contacts = await getBranchContacts(fromDate, toDate)

  return (
    <AdminShell title="Forms Data">
      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Branch Contact Forms</h1>
        </div>
        <form className="grid gap-4 border-b border-[#dde3ea] p-5 md:grid-cols-[180px_180px_auto]" method="get">
          <label className="flex flex-col gap-2 text-sm font-medium text-[#40516a]">
            From Date
            <input
              className="h-10 rounded border border-[#cfd8e3] px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
              defaultValue={fromDate}
              name="fromDate"
              required
              type="date"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-[#40516a]">
            To Date
            <input
              className="h-10 rounded border border-[#cfd8e3] px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
              defaultValue={toDate}
              name="toDate"
              required
              type="date"
            />
          </label>

          <div className="flex items-end">
            <button
              className="h-10 rounded bg-[#287f71] px-5 text-sm font-semibold text-white transition hover:bg-[#216c60]"
              type="submit"
            >
              Submit
            </button>
          </div>
        </form>
        <BranchContactsDatatable rows={contacts} />
      </section>
    </AdminShell>
  )
}

async function getBranchContacts(fromDate: string, toDate: string): Promise<BranchContactRow[]> {
  await ensureEnquiryBranchContactColumns()

  const result = await pool.query<BranchContactRow>(
    `SELECT
       contacts.id,
       contacts.branch_id,
       COALESCE(branches.branch_name, '') AS branch_name,
       COALESCE(contacts.city, branches.city, '') AS city,
       COALESCE(contacts.area, branches.area, '') AS area,
       COALESCE(contacts.state, branches.state, '') AS state,
       contacts.name,
       contacts.contact,
       contacts.weight,
       contacts.gold_type,
       COALESCE(contacts.language, '') AS language,
       COALESCE(contacts.gclid, '') AS gclid,
       COALESCE(contacts.utm_source, '') AS utm_source,
       COALESCE(contacts.utm_campaign, '') AS utm_campaign,
       COALESCE(contacts.keyword, '') AS keyword,
       COALESCE(contacts.adgroupid, '') AS adgroupid,
       to_char(contacts.date, 'YYYY-MM-DD') AS date,
       to_char(contacts.time, 'HH24:MI:SS') AS time
     FROM public.enquiry AS contacts
     LEFT JOIN public.branches AS branches ON branches.branch_id = contacts.branch_id
     WHERE trim(contacts.form) = 'Branch'
       AND ($1::date IS NULL OR contacts.date >= $1::date)
       AND ($2::date IS NULL OR contacts.date <= $2::date)
     ORDER BY contacts.date DESC, contacts.time DESC, contacts.id DESC`,
    [fromDate || null, toDate || null],
  )

  return result.rows
}

async function ensureEnquiryBranchContactColumns() {
  await pool.query(`
    ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS city TEXT;
    ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS area TEXT;
    ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS language TEXT;
  `)
}

function getParamValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] || ''
  }

  return value || ''
}

function getDateParamValue(value: string | string[] | undefined) {
  const dateValue = getParamValue(value)

  return isValidDateValue(dateValue) ? dateValue : ''
}

function getTodayDateValue() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  }).formatToParts(new Date())
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))

  return `${values.year}-${values.month}-${values.day}`
}

function isValidDateValue(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}
