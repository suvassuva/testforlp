'use client'

import { useState } from 'react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import { formatRateForDisplay } from '@/lib/formatGoldRate'
import type { GoldRates } from '@/lib/goldRates'

type RateFormState = {
  rate22k: string
  rate24k: string
}

export function RateForm({
  apiEndpoint = '/api/rates',
  initialRates,
  successDescription = 'Rates and product prices updated.',
  title = 'Gold Rate',
}: {
  apiEndpoint?: string
  initialRates: GoldRates
  successDescription?: string
  title?: string
}) {
  const [form, setForm] = useState<RateFormState>({
    rate22k: initialRates.rate22k,
    rate24k: initialRates.rate24k,
  })
  const [savedRates, setSavedRates] = useState(initialRates)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function updateForm(key: keyof RateFormState, value: string) {
    setForm((currentForm) => ({ ...currentForm, [key]: value }))
  }

  async function saveRates() {
    setSaving(true)
    setError('')

    try {
      const response = await fetch(apiEndpoint, {
        body: JSON.stringify(form),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(data?.message || 'Failed to save rates')
      }

      const data = (await response.json()) as GoldRates
      setSavedRates(data)
      setForm({
        rate22k: data.rate22k,
        rate24k: data.rate24k,
      })
      showSuccessToast({ title: 'Success', description: successDescription })
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to save rates'
      setError(message)
      showErrorToast({ title: 'Save Failed', description: message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
      <div className="border-b border-[#dde3ea] px-5 py-4">
        <h2 className="text-base font-bold text-[#40516a]">{title}</h2>
      </div>

      <form
        className="grid gap-5 p-5 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault()
          void saveRates()
        }}
      >
        {error ? <p className="rounded border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#be123c] md:col-span-2">{error}</p> : null}
        <RateInput label="24K Rate" onChange={(value) => updateForm('rate24k', value)} value={form.rate24k} />
        <RateInput label="22K Rate" onChange={(value) => updateForm('rate22k', value)} value={form.rate22k} />

        <div className="grid gap-4 rounded border border-[#dde3ea] bg-[#f8fafc] p-4 md:col-span-2 md:grid-cols-2">
          <PreviewCard label="24K" value={savedRates.rate24k} />
          <PreviewCard label="22K" value={savedRates.rate22k} />
        </div>

        <div className="flex justify-end border-t border-[#dde3ea] pt-4 md:col-span-2">
          <button className="rounded bg-[#287f71] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={saving} type="submit">
            {saving ? 'Saving...' : 'Save Rate'}
          </button>
        </div>
      </form>
    </section>
  )
}

function RateInput({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
      {label}
      <input
        className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        inputMode="decimal"
        min="0"
        onChange={(event) => onChange(event.target.value)}
        placeholder="Enter rate per gram"
        required
        step="0.01"
        type="number"
        value={value}
      />
    </label>
  )
}

function PreviewCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-[#e2e8f0] bg-white px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#a80e15]">{label}</p>
      <p className="mt-1 text-2xl font-bold text-[#29364d]">{formatRateForDisplay(value)}</p>
      <p className="mt-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#667085]">Per gram</p>
    </div>
  )
}
