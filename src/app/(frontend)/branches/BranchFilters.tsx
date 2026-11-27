'use client'

import { Search } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

type Props = {
  selectedCity: string
  selectedState: string
  stateCities: Record<string, string[]>
  states: string[]
}

export function BranchFilters({ selectedCity, selectedState, stateCities, states }: Props) {
  const [state, setState] = useState(selectedState)
  const [city, setCity] = useState(selectedCity)

  const cities = useMemo(() => {
    if (state) {
      return stateCities[state] || []
    }

    return Array.from(new Set(Object.values(stateCities).flat())).sort((first, second) =>
      first.localeCompare(second),
    )
  }, [state, stateCities])

  return (
    <form action="/branches/" className="container grid gap-4 md:grid-cols-[1fr_1fr_auto]" method="get">
      <label className="block">
        <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[#9e1419]">
          State
        </span>
        <select
          className="h-12 w-full rounded-lg border border-[#ead8c8] bg-white px-4 text-sm text-[#27211f] outline-none transition focus:border-[#b71920] focus:ring-4 focus:ring-red-100"
          name="state"
          onChange={(event) => {
            setState(event.target.value)
            setCity('')
          }}
          value={state}
        >
          <option value="">All states</option>
          {states.map((stateOption) => (
            <option key={stateOption} value={stateOption}>
              {stateOption}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-[#9e1419]">
          City
        </span>
        <select
          className="h-12 w-full rounded-lg border border-[#ead8c8] bg-white px-4 text-sm text-[#27211f] outline-none transition focus:border-[#b71920] focus:ring-4 focus:ring-red-100"
          name="city"
          onChange={(event) => setCity(event.target.value)}
          value={city}
        >
          <option value="">All cities</option>
          {cities.map((cityOption) => (
            <option key={cityOption} value={cityOption}>
              {cityOption}
            </option>
          ))}
        </select>
      </label>

      <div className="flex gap-3 self-end">
        <button
          className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#b71920] px-6 text-sm font-bold text-white transition hover:bg-[#941014]"
          type="submit"
        >
          <Search className="h-4 w-4" />
          Filter
        </button>

        <Link
          className="inline-flex h-12 items-center justify-center rounded-lg border border-[#ead8c8] bg-white px-5 text-sm font-bold text-[#9e1419] transition hover:bg-[#fff3e6]"
          href="/branches"
        >
          Reset
        </Link>
      </div>
    </form>
  )
}
