import type { Metadata } from 'next'

import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  Home,
  MapPin,
  Megaphone,
  Newspaper,
  Power,
  Rocket,
  ShoppingBag,
  Store,
  Users,
  UserSquare2,
  Wrench,
  XCircle,
} from 'lucide-react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getLeadChannelStats } from '@/lib/dashboardLeadStats'
import { isValidEnquiryDate } from '@/lib/enquiryForms'

import { AdminShell } from '../../components/AdminShell'
import { StatCard, type StatCardTone } from '../../components/StatCard'
import { LeadChannelChart } from './LeadChannelChart'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Dashboard | Attica Gold Company',
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type DashboardStats = {
  activeBranches: number
  deliveredOrders: number
  formCounts: FormCount[]
  formSubmissions: number
  inactiveBranches: number
  pendingOrders: number
  rejectedOrders: number
  totalBranches: number
  totalOrders: number
}

type FormCount = {
  count: number
  label: string
}

const formCountDefinitions: {
  forms: string[]
  label: string
  icon: typeof Store
  tone: StatCardTone
}[] = [
  { forms: ['Branch'], icon: Store, label: 'Branch', tone: 'teal' },
  { forms: ['Contact Us'], icon: Users, label: 'Contacts', tone: 'orange' },
  { forms: ['Home Page'], icon: Home, label: 'Home Page', tone: 'blue' },
  { forms: ['Landing Page'], icon: Rocket, label: 'Landing Page', tone: 'purple' },
  { forms: ['Ads Page'], icon: Megaphone, label: 'Ads Page', tone: 'pink' },
  { forms: ['Blog Page', 'Blog Valuation Form'], icon: Newspaper, label: 'Blog Page', tone: 'green' },
  { forms: ['Service Page'], icon: Wrench, label: 'Service Page', tone: 'orange' },
  { forms: ['About Us'], icon: UserSquare2, label: 'About Us', tone: 'purple' },
]

type DashboardSearchParams = {
  range?: string | string[]
  fromDate?: string | string[]
  toDate?: string | string[]
}

export default async function DashboardIndexPage({
  searchParams,
}: {
  searchParams: Promise<DashboardSearchParams>
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const params = await searchParams
  const { range, fromDate, toDate } = resolveLeadDateRange(params)
  const [stats, leadStats] = await Promise.all([
    getDashboardStats(),
    getLeadChannelStats(fromDate, toDate),
  ])

  const organicTotal = leadStats.totals.organic
  const paidTotal = leadStats.totals.paid
  const leadGrandTotal = organicTotal + paidTotal
  const organicPercent = leadGrandTotal > 0 ? Math.round((organicTotal / leadGrandTotal) * 1000) / 10 : 0
  const paidPercent = leadGrandTotal > 0 ? Math.round((paidTotal / leadGrandTotal) * 1000) / 10 : 0
  const organicSparkline = leadStats.daily.map((point) => point.organic)
  const paidSparkline = leadStats.daily.map((point) => point.paid)

  return (
    <AdminShell title="">
      <section>
        <h2 className="mb-3 text-base font-bold text-[#40516a]">Jewellery Shopping</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={ShoppingBag} label="Total Orders" tone="blue" value={stats.totalOrders} />
          <StatCard icon={Clock} label="Pending Orders" tone="orange" value={stats.pendingOrders} />
          <StatCard icon={XCircle} label="Rejected Orders" tone="red" value={stats.rejectedOrders} />
          <StatCard
            icon={CheckCircle2}
            label="Delivered Orders"
            tone="green"
            value={stats.deliveredOrders}
          />
          <StatCard icon={Building2} label="Total Branches" tone="purple" value={stats.totalBranches} />
          <StatCard icon={MapPin} label="Active Branches" tone="teal" value={stats.activeBranches} />
          <StatCard icon={Power} label="Inactive Branches" tone="gray" value={stats.inactiveBranches} />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-base font-bold text-[#40516a]">Page Leads</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={FileText} label="Total Forms" tone="blue" value={stats.formSubmissions} />
          {stats.formCounts.map((formCount) => {
            const definition = formCountDefinitions.find((item) => item.label === formCount.label)

            return (
              <StatCard
                key={formCount.label}
                icon={definition?.icon || FileText}
                label={formCount.label}
                tone={definition?.tone || 'gray'}
                value={formCount.count}
              />
            )
          })}
        </div>
      </section>

      <section className="mt-6 rounded bg-white">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h2 className="text-base font-bold text-[#40516a]">Organic vs Paid Leads</h2>
        </div>

        <form
          className="grid gap-4 border-b border-[#dde3ea] p-5 md:grid-cols-[auto_180px_180px_auto]"
          method="get"
        >
          <label className="flex flex-col gap-2 text-sm font-medium text-[#40516a]">
            Range
            <select
              className="h-10 rounded border border-[#cfd8e3] bg-white px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
              defaultValue={range}
              name="range"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
              <option value="custom">Custom Range</option>
            </select>
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-[#40516a]">
            From Date
            <input
              className="h-10 rounded border border-[#cfd8e3] px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
              defaultValue={fromDate}
              name="fromDate"
              type="date"
            />
          </label>

          <label className="flex flex-col gap-2 text-sm font-medium text-[#40516a]">
            To Date
            <input
              className="h-10 rounded border border-[#cfd8e3] px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
              defaultValue={toDate}
              name="toDate"
              type="date"
            />
          </label>

          <div className="flex items-end">
            <button
              className="h-10 rounded bg-[#287f71] px-5 text-sm font-semibold text-white transition hover:bg-[#216c60]"
              type="submit"
            >
              Apply
            </button>
          </div>
        </form>

        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <StatCard
            badge={`${organicPercent}%`}
            icon={Users}
            label="Organic Leads"
            sparkline={organicSparkline}
            tone="green"
            value={organicTotal}
          />
          <StatCard
            badge={`${paidPercent}%`}
            icon={Globe}
            label="Paid Leads"
            sparkline={paidSparkline}
            tone="blue"
            value={paidTotal}
          />
        </div>

        <div className="px-5 pb-5">
          <LeadChannelChart daily={leadStats.daily} />
        </div>
      </section>
    </AdminShell>
  )
}

function resolveLeadDateRange(params: DashboardSearchParams) {
  const range = getParamValue(params.range) || 'today'
  const today = getTodayDateValue()
  const yesterday = getYesterdayDateValue()

  if (range === 'yesterday') {
    return { range, fromDate: yesterday, toDate: yesterday }
  }

  if (range === 'week') {
    return { range, fromDate: getDaysAgoDateValue(6), toDate: today }
  }

  if (range === 'month') {
    return { range, fromDate: getDaysAgoDateValue(29), toDate: today }
  }

  if (range === 'custom') {
    const fromDate = getDateParamValue(params.fromDate) || today
    const toDate = getDateParamValue(params.toDate) || today

    return { range, fromDate, toDate }
  }

  return { range: 'today', fromDate: today, toDate: today }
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

function getYesterdayDateValue() {
  return getDaysAgoDateValue(1)
}

function getDaysAgoDateValue(days: number) {
  const todayValue = getTodayDateValue()
  const target = new Date(`${todayValue}T00:00:00Z`)
  target.setUTCDate(target.getUTCDate() - days)

  return target.toISOString().slice(0, 10)
}

async function getDashboardStats(): Promise<DashboardStats> {
  const [branchResult, contactResult, formCountResult, orderResult] = await Promise.all([
    pool.query<{ active: string; inactive: string; total: string }>(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE status = 1)::text AS active,
         COUNT(*) FILTER (WHERE status <> 1)::text AS inactive
       FROM public.branches`,
    ),
    pool.query<{ total: string }>(`SELECT COUNT(*)::text AS total FROM public.enquiry`),
    pool.query<{ count: string; form: string }>(
      `SELECT trim(form) AS form, COUNT(*)::text AS count
       FROM public.enquiry
       GROUP BY trim(form)`,
    ),
    pool.query<{
      delivered: string
      pending: string
      rejected: string
      total: string
    }>(
      `SELECT
         COUNT(*)::text AS total,
         COUNT(*) FILTER (WHERE lower(COALESCE(status, '')) = 'pending')::text AS pending,
         COUNT(*) FILTER (WHERE lower(COALESCE(status, '')) = 'rejected')::text AS rejected,
         COUNT(*) FILTER (WHERE lower(COALESCE(status, '')) = 'delivered')::text AS delivered
       FROM public.orders`,
    ),
  ])
  const branchStats = branchResult.rows[0]
  const contactStats = contactResult.rows[0]
  const orderStats = orderResult.rows[0]
  const countsByForm = new Map(
    formCountResult.rows.map((row) => [row.form, Number.parseInt(row.count || '0', 10)]),
  )

  return {
    activeBranches: Number.parseInt(branchStats?.active || '0', 10),
    deliveredOrders: Number.parseInt(orderStats?.delivered || '0', 10),
    formCounts: formCountDefinitions.map((definition) => ({
      count: definition.forms.reduce((total, form) => total + (countsByForm.get(form) || 0), 0),
      label: definition.label,
    })),
    formSubmissions: Number.parseInt(contactStats?.total || '0', 10),
    inactiveBranches: Number.parseInt(branchStats?.inactive || '0', 10),
    pendingOrders: Number.parseInt(orderStats?.pending || '0', 10),
    rejectedOrders: Number.parseInt(orderStats?.rejected || '0', 10),
    totalBranches: Number.parseInt(branchStats?.total || '0', 10),
    totalOrders: Number.parseInt(orderStats?.total || '0', 10),
  }
}
