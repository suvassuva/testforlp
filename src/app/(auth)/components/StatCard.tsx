import type { LucideIcon } from 'lucide-react'

export type StatCardSparklinePoint = number

export type StatCardTone = 'blue' | 'orange' | 'red' | 'green' | 'purple' | 'teal' | 'gray' | 'pink'

const toneStyles: Record<StatCardTone, { bg: string; icon: string; line: string }> = {
  blue: { bg: '#e8f1fd', icon: '#2a78d6', line: '#2a78d6' },
  gray: { bg: '#eef0f2', icon: '#667085', line: '#98a2b3' },
  green: { bg: '#e6f6ee', icon: '#1baf7a', line: '#1baf7a' },
  orange: { bg: '#fdf0e6', icon: '#eb6834', line: '#eb6834' },
  pink: { bg: '#fdeaf1', icon: '#e87ba4', line: '#e87ba4' },
  purple: { bg: '#efecfa', icon: '#4a3aa7', line: '#4a3aa7' },
  red: { bg: '#fbeaea', icon: '#e34948', line: '#e34948' },
  teal: { bg: '#e6f4f2', icon: '#287f71', line: '#287f71' },
}

export function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  sparkline,
  badge,
}: {
  icon: LucideIcon
  label: string
  value: number | string
  tone: StatCardTone
  sparkline?: StatCardSparklinePoint[]
  badge?: string
}) {
  const colors = toneStyles[tone]

  return (
    <section className="flex items-center justify-between gap-3 rounded-xl bg-white px-5 py-4">
      <div className="flex items-center gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: colors.bg }}
        >
          <Icon color={colors.icon} size={20} strokeWidth={2} />
        </span>
        <div>
          <p className="text-sm font-medium text-[#667085]">{label}</p>
          <div className="mt-1 flex items-center gap-2">
            <p className="text-2xl font-bold text-[#1d2939]">{value}</p>
            {badge ? (
              <span
                className="rounded-full px-2 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: colors.bg, color: colors.icon }}
              >
                {badge}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      {sparkline && sparkline.length > 1 ? (
        <Sparkline color={colors.line} values={sparkline} />
      ) : null}
    </section>
  )
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const width = 72
  const height = 32
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const range = max - min || 1
  const step = width / (values.length - 1)
  const points = values
    .map((value, index) => {
      const x = index * step
      const y = height - ((value - min) / range) * height
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <svg className="shrink-0" height={height} viewBox={`0 0 ${width} ${height}`} width={width}>
      <polyline
        fill="none"
        points={points}
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
      />
    </svg>
  )
}
