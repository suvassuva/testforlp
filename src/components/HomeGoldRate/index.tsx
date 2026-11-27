import { TrendingUp } from 'lucide-react'

import { formatRateForDisplay } from '@/lib/formatGoldRate'
import { getCurrentBuyingGoldRates } from '@/lib/buyingGoldRates'

export async function HomeGoldRate() {
  const rates = await getCurrentBuyingGoldRates()
  const goldRates = [
    { purity: '24K', value: formatRateForDisplay(rates.rate24k) },
    { purity: '22K', value: formatRateForDisplay(rates.rate22k) },
  ]

  return (
    <section
      aria-labelledby="home-gold-rate-title"
      className="relative overflow-hidden bg-gradient-to-r from-[#8f080e] via-[#b71920] to-[#8f080e] text-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_center,#ffd579_0,transparent_52%)]"
      />
      <div className="container relative grid max-w-5xl items-center gap-6 py-8 md:grid-cols-2 md:gap-14 md:py-10">
        <div className="text-center md:border-r md:border-[#f3cb73]/35 md:pr-14 md:text-left">
          <div className="flex items-center justify-center gap-2 text-[#ffd579] md:justify-start">
            <TrendingUp className="h-4 w-4" />
            <p className="text-xs font-bold uppercase tracking-[0.2em]">Live market update</p>
          </div>
          <h2
            className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl"
            id="home-gold-rate-title"
          >
            Today&apos;s Gold Rate
          </h2>
          <p className="mt-2 text-sm leading-6 text-red-100">
            Indicative rate per gram. Get your gold evaluated transparently at your nearest Attica
            branch.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 overflow-hidden rounded-xl border border-[#f3cb73]/70 bg-white text-[#34291e] shadow-[0_14px_35px_rgba(68,0,4,.24)]">
          {goldRates.map((rate, index) => (
            <div
              className={`min-w-32 px-5 py-4 text-center sm:min-w-40 sm:px-7 ${
                index ? 'border-l border-[#ead3a2]' : ''
              }`}
              key={rate.purity}
            >
              <span className="text-xs font-bold tracking-[0.14em] text-[#a80e15]">
                {rate.purity}
              </span>
              <strong className="mt-1 block text-2xl font-bold tracking-tight sm:text-3xl">
                {rate.value}
              </strong>
              <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                Per gram
              </span>
            </div>
          ))}
        </div>

      </div>
    </section>
  )
}
