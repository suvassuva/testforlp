import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

import { AdminShell } from '../../../components/AdminShell'
import {
  ContactsDatatable,
  type ContactColumnKey,
  type ContactRow,
} from '../../../contact/index/ContactsDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Blog Page Enquiries | Attica Gold Company',
}

type BlogContactSearchParams = {
  fromDate?: string | string[]
  toDate?: string | string[]
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const blogContactColumns: ContactColumnKey[] = [
  'date',
  'time',
  'post_title',
  'name',
  'contact',
  'weight',
  'state',
  'gclid',
  'utm_source',
  'utm_campaign',
  'keyword',
  'adgroupid',
]

export default async function BlogContactIndexPage({
  searchParams,
}: {
  searchParams: Promise<BlogContactSearchParams>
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
  const contacts = await getBlogContacts(fromDate, toDate)

  return (
    <AdminShell title="Blog Page Enquiries">
      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Blog Page Data</h1>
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
        <ContactsDatatable
          defaultSortDirection="desc"
          defaultSortKey="time"
          rows={contacts}
          visibleColumnKeys={blogContactColumns}
        />
      </section>
    </AdminShell>
  )
}

async function getBlogContacts(fromDate: string, toDate: string): Promise<ContactRow[]> {
  await ensureEnquiryBlogColumns()

  const result = await pool.query<ContactRow>(
    `SELECT
       enquiry.id,
       enquiry.form,
       enquiry.name,
       enquiry.contact,
       enquiry.weight,
       enquiry.gold_type,
       enquiry.state,
       COALESCE(enquiry.city, '') AS city,
       COALESCE(enquiry.area, '') AS area,
       COALESCE(enquiry.language, '') AS language,
       COALESCE(enquiry.gclid, '') AS gclid,
       COALESCE(enquiry.utm_source, '') AS utm_source,
       COALESCE(enquiry.utm_campaign, '') AS utm_campaign,
       COALESCE(enquiry.keyword, '') AS keyword,
       COALESCE(enquiry.adgroupid, '') AS adgroupid,
       COALESCE(enquiry.post_id::text, '') AS post_id,
       COALESCE(posts.title, '') AS post_title,
       to_char(enquiry.date, 'YYYY-MM-DD') AS date,
       to_char(enquiry.time, 'HH24:MI:SS') AS time,
       to_char(enquiry.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at
     FROM public.enquiry
     LEFT JOIN public.posts ON posts.id = enquiry.post_id
     WHERE trim(enquiry.form) IN ('Blog Page', 'Blog Valuation Form')
       AND ($1::date IS NULL OR enquiry.date >= $1::date)
       AND ($2::date IS NULL OR enquiry.date <= $2::date)
     ORDER BY enquiry.date DESC, enquiry.time DESC, enquiry.id DESC`,
    [fromDate || null, toDate || null],
  )

  return result.rows
}

async function ensureEnquiryBlogColumns() {
  await pool.query(`
    ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS city TEXT;
    ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS area TEXT;
    ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS language TEXT;
    ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS post_id INTEGER;
    CREATE INDEX IF NOT EXISTS enquiry_post_id_idx ON public.enquiry (post_id);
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
