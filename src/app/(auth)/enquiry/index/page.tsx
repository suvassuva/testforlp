import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import {
  ALL_ENQUIRY_FORMS_VALUE,
  getEnquiryColumnsForForm,
  getEnquiryFormOptions,
  getEnquiryRows,
  getEnquirySummaryStats,
  isValidEnquiryDate,
} from '@/lib/enquiryForms'

import { AdminShell } from '../../components/AdminShell'
import { EnquiryResultsTable } from './EnquiryResultsTable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Enquiry Forms | Attica Gold Company',
}

type EnquirySearchParams = {
  form?: string | string[]
  fromDate?: string | string[]
  toDate?: string | string[]
}

export default async function EnquiryIndexPage({
  searchParams,
}: {
  searchParams: Promise<EnquirySearchParams>
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const params = await searchParams
  const today = getTodayDateValue()
  const selectedForm = getParamValue(params.form) || ALL_ENQUIRY_FORMS_VALUE
  const fromDate = getDateParamValue(params.fromDate) || today
  const toDate = getDateParamValue(params.toDate) || today
  const formOptions = await getEnquiryFormOptions()
  const hasSubmitted = Boolean(selectedForm && fromDate && toDate)
  const [stats, rows] = await Promise.all([
    getEnquirySummaryStats(selectedForm, fromDate, toDate, formOptions),
    hasSubmitted ? getEnquiryRows(selectedForm, fromDate, toDate) : [],
  ])
  const columns = getEnquiryColumnsForForm(selectedForm)
  const resultsName = selectedForm === ALL_ENQUIRY_FORMS_VALUE ? 'All Forms' : selectedForm

  return (
    <AdminShell title="Enquiry Forms">
      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total Forms" value={stats.totalForms} />
        {stats.formCounts.map((formCount) => (
          <SummaryCard key={formCount.label} label={formCount.label} value={formCount.count} />
        ))}
      </div>

      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Enquiry Form Filter</h1>
        </div>

        <form className="grid gap-4 p-5 md:grid-cols-[minmax(220px,1fr)_180px_180px_auto]" method="get">
          <label className="flex flex-col gap-2 text-sm font-medium text-[#40516a]">
            Enquiry Form
            <select
              className="h-10 rounded border border-[#cfd8e3] bg-white px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
              defaultValue={selectedForm}
              name="form"
              required
            >
              <option value="">Select form</option>
              <option value={ALL_ENQUIRY_FORMS_VALUE}>All</option>
              {formOptions.map((formName) => (
                <option key={formName} value={formName}>
                  {formName}
                </option>
              ))}
            </select>
          </label>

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
      </section>

      {hasSubmitted ? (
        <section className="mt-6 rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
          <div className="border-b border-[#dde3ea] px-5 py-4">
            <h2 className="text-base font-bold text-[#40516a]">{resultsName} Data</h2>
          </div>
          <EnquiryResultsTable columns={columns} formName={resultsName} rows={rows} />
        </section>
      ) : null}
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

function getParamValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] || ''
  }

  return value || ''
}

function getDateParamValue(value: string | string[] | undefined) {
  const dateValue = getParamValue(value)

  return isValidEnquiryDate(dateValue) ? dateValue : ''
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
