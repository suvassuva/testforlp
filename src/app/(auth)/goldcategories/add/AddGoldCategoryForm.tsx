'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { showErrorToast } from '@/lib/appToast'

type GoldCategoryForm = {
  icon: string
  name: string
}

const initialForm: GoldCategoryForm = {
  icon: '',
  name: '',
}

export function AddGoldCategoryForm() {
  const router = useRouter()
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function updateForm(key: keyof GoldCategoryForm, value: string) {
    setForm((currentForm) => ({ ...currentForm, [key]: value }))
  }

  async function saveGoldCategory() {
    setSaving(true)
    setError('')

    try {
      const response = await fetch('/api/goldcategories', {
        body: JSON.stringify(form),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })
      const data = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to add gold category')
      }

      router.push('/goldcategories/index?success=gold_category_created')
      router.refresh()
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to add gold category'
      setError(message)
      showErrorToast({ title: 'Save Failed', description: message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="grid gap-4 p-5"
      onSubmit={(event) => {
        event.preventDefault()
        void saveGoldCategory()
      }}
    >
      {error ? (
        <p className="rounded border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#be123c]">
          {error}
        </p>
      ) : null}

      <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
        Gold Category Name
        <input
          className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
          onChange={(event) => updateForm('name', event.target.value)}
          placeholder="Gold Jewellery"
          required
          value={form.name}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
        Icon Class or SVG
        <textarea
          className="min-h-24 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
          onChange={(event) => updateForm('icon', event.target.value)}
          placeholder="lucide lucide-gem h-4 w-4 or paste full SVG"
          value={form.icon}
        />
      </label>

      <div className="flex justify-end gap-2 border-t border-[#dde3ea] pt-4">
        <button
          className="rounded border border-[#d9e0e7] px-4 py-2 text-sm font-semibold text-[#40516a]"
          onClick={() => router.push('/goldcategories/index')}
          type="button"
        >
          Cancel
        </button>
        <button
          className="rounded bg-[#287f71] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          disabled={saving}
          type="submit"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  )
}
