import { Pool } from 'pg'

import { isPaidLeadForm } from './enquiryLeadSheet'

export type LeadChannelTotals = {
  organic: number
  paid: number
}

export type LeadChannelDayPoint = {
  date: string
  organic: number
  paid: number
}

export type LeadChannelStats = {
  totals: LeadChannelTotals
  daily: LeadChannelDayPoint[]
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export async function getLeadChannelStats(
  fromDate: string,
  toDate: string,
): Promise<LeadChannelStats> {
  const result = await pool.query<{ date: string; form: string; count: string }>(
    `SELECT
       to_char(enquiry.date, 'YYYY-MM-DD') AS date,
       trim(enquiry.form) AS form,
       COUNT(*)::text AS count
     FROM public.enquiry
     WHERE enquiry.date >= $1::date
       AND enquiry.date <= $2::date
     GROUP BY enquiry.date, trim(enquiry.form)
     ORDER BY enquiry.date ASC`,
    [fromDate, toDate],
  )

  const dailyByDate = new Map<string, LeadChannelDayPoint>()
  const totals: LeadChannelTotals = { organic: 0, paid: 0 }

  for (const row of result.rows) {
    const count = Number.parseInt(row.count || '0', 10)
    const isPaid = isPaidLeadForm(row.form)
    const existing = dailyByDate.get(row.date) || { date: row.date, organic: 0, paid: 0 }

    if (isPaid) {
      existing.paid += count
      totals.paid += count
    } else {
      existing.organic += count
      totals.organic += count
    }

    dailyByDate.set(row.date, existing)
  }

  const daily = fillMissingDates(fromDate, toDate, dailyByDate)

  return { totals, daily }
}

function fillMissingDates(
  fromDate: string,
  toDate: string,
  dailyByDate: Map<string, LeadChannelDayPoint>,
) {
  const points: LeadChannelDayPoint[] = []
  const cursor = new Date(`${fromDate}T00:00:00Z`)
  const end = new Date(`${toDate}T00:00:00Z`)

  while (cursor.getTime() <= end.getTime()) {
    const dateKey = cursor.toISOString().slice(0, 10)
    points.push(dailyByDate.get(dateKey) || { date: dateKey, organic: 0, paid: 0 })
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  return points
}
