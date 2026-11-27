'use client'

import { TrendingUp } from 'lucide-react'
import React, { useEffect, useState } from 'react'

import { formatRateForDisplay } from '@/lib/formatGoldRate'
import { cn } from '@/utilities/ui'

type PublicGoldRates = {
  rate22k: string
  rate24k: string
  updatedAt: string | null
}

// Client component: RichText is rendered inside client components too (e.g.
// the Form block), so this widget must not import the pg-backed rates lib
// directly — it fetches the public rates endpoint instead.
export function GoldRateWidget({ className }: { className?: string }) {
  const [rates, setRates] = useState<PublicGoldRates | null>(null)

  useEffect(() => {
    let cancelled = false

    void fetch('/api/gold-rates')
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as PublicGoldRates | null
        if (!cancelled && response.ok && payload?.rate24k) setRates(payload)
      })
      .catch(() => undefined)

    return () => {
      cancelled = true
    }
  }, [])

  const tiles = [
    { purity: '24K', value: rates ? formatRateForDisplay(rates.rate24k) : '—' },
    { purity: '22K', value: rates ? formatRateForDisplay(rates.rate22k) : '—' },
  ]
  const updated = rates?.updatedAt
    ? new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(rates.updatedAt))
    : null

  return (
    <div
      className={cn(
        'not-prose relative my-6 overflow-hidden rounded-xl bg-gradient-to-r from-[#8f080e] via-[#b71920] to-[#8f080e] p-4 text-white shadow-md sm:p-5',
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_center,#ffd579_0,transparent_52%)]"
      />
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[#ffd579]">
            <TrendingUp className="h-3.5 w-3.5 shrink-0" />
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffd579]">
            Market update
          </p>
          </div>
          <p className="mt-1 text-lg font-bold leading-snug text-white">Today&rsquo;s Gold Rate</p>
          <p className="mt-1 text-[11px] leading-relaxed text-red-100">
            {updated ? `Updated ${updated} · ` : ''}Indicative rate — final price after purity test
            at your nearest branch.
          </p>
        </div>
        <div className="grid shrink-0 grid-cols-2 self-start overflow-hidden rounded-lg border border-[#f3cb73]/70 bg-white text-[#34291e] sm:self-center">
          {tiles.map((tile, index) => (
            <div
              className={`px-4 py-2.5 text-center ${index ? 'border-l border-[#ead3a2]' : ''}`}
              key={tile.purity}
            >
              <span className="text-[10px] font-bold tracking-[0.14em] text-[#a80e15]">
                {tile.purity}
              </span>
              <strong className="block text-lg font-bold leading-tight tracking-tight">
                {tile.value}
              </strong>
              <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Per gram
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
