'use client'

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { LeadChannelDayPoint } from '@/lib/dashboardLeadStats'

const ORGANIC_COLOR = '#1baf7a'
const PAID_COLOR = '#2a78d6'

export function LeadChannelChart({ daily }: { daily: LeadChannelDayPoint[] }) {
  return (
    <ResponsiveContainer height={320} width="100%">
      <LineChart data={daily} margin={{ bottom: 8, left: 4, right: 16, top: 8 }}>
        <CartesianGrid stroke="#e1e0d9" vertical={false} />
        <XAxis
          dataKey="date"
          stroke="#c3c2b7"
          tick={{ fill: '#898781', fontSize: 12 }}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          stroke="#c3c2b7"
          tick={{ fill: '#898781', fontSize: 12 }}
          tickLine={false}
          width={36}
        />
        <Tooltip
          contentStyle={{
            border: '1px solid #dde3ea',
            borderRadius: 6,
            fontSize: 13,
          }}
          labelStyle={{ color: '#40516a', fontWeight: 600 }}
        />
        <Legend wrapperStyle={{ fontSize: 13 }} />
        <Line
          dataKey="organic"
          dot={false}
          name="Organic"
          stroke={ORGANIC_COLOR}
          strokeWidth={2}
          type="monotone"
        />
        <Line
          dataKey="paid"
          dot={false}
          name="Paid"
          stroke={PAID_COLOR}
          strokeWidth={2}
          type="monotone"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
