'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { showErrorToast } from '@/lib/appToast'
import { ADMIN_PASSWORD_MIN_LENGTH } from '@/lib/adminPasswordPolicy'

type AdminForm = {
  email: string
  name: string
  password: string
}

const initialForm: AdminForm = {
  email: '',
  name: '',
  password: '',
}

export function AddAdminForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)

  function updateForm(key: keyof AdminForm, value: string) {
    setForm((currentForm) => ({ ...currentForm, [key]: value }))
  }

  async function saveAdmin() {
    setSaving(true)
    setError('')

    try {
      const response = await fetch('/api/admins', {
        body: JSON.stringify(form),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      })
      const data = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to add admin')
      }

      router.push('/admins/index')
      router.refresh()
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to add admin'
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
        void saveAdmin()
      }}
    >
      {error ? (
        <p className="rounded border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#be123c]">
          {error}
        </p>
      ) : null}

      <TextField
        label="Name"
        onChange={(value) => updateForm('name', value)}
        placeholder="Admin name"
        required
        value={form.name}
      />
      <TextField
        label="Email"
        onChange={(value) => updateForm('email', value)}
        placeholder="admin@example.com"
        required
        type="email"
        value={form.email}
      />
      <TextField
        label="Password"
        minLength={ADMIN_PASSWORD_MIN_LENGTH}
        onChange={(value) => updateForm('password', value)}
        placeholder={`Minimum ${ADMIN_PASSWORD_MIN_LENGTH} characters`}
        required
        type="password"
        value={form.password}
      />

      <div className="flex justify-end gap-2 border-t border-[#dde3ea] pt-4">
        <button
          className="rounded border border-[#d9e0e7] px-4 py-2 text-sm font-semibold text-[#40516a]"
          onClick={() => router.push('/admins/index')}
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

function TextField({
  label,
  maxLength,
  minLength,
  onChange,
  placeholder,
  required,
  type = 'text',
  value,
}: {
  label: string
  maxLength?: number
  minLength?: number
  onChange: (value: string) => void
  placeholder: string
  required?: boolean
  type?: string
  value: string
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
      {label}
      <input
        className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        maxLength={maxLength}
        minLength={minLength}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        type={type}
        value={value}
      />
    </label>
  )
}
