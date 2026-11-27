'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { showErrorToast } from '@/lib/appToast'
import { defaultMetaKeyword, KeywordBadges } from '../components/KeywordBadges'

type BranchForm = {
  addressline: string
  area: string
  branch_id: string
  branch_name: string
  city: string
  latitude: string
  longitude: string
  meta_description: string
  meta_keyword: string
  meta_title: string
  pincode: string
  state: string
  status: string
  timings: string
  url: string
}

const initialForm: BranchForm = {
  addressline: '',
  area: '',
  branch_id: '',
  branch_name: '',
  city: '',
  latitude: '',
  longitude: '',
  meta_description: '',
  meta_keyword: defaultMetaKeyword,
  meta_title: '',
  pincode: '',
  state: '',
  status: '1',
  timings: '9:30 AM - 6:30 PM',
  url: '',
}

export function AddBranchForm() {
  const router = useRouter()
  const [form, setForm] = useState(initialForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState('')

  function updateForm(key: keyof BranchForm, value: string) {
    setForm((currentForm) => ({ ...currentForm, [key]: value }))
  }

  function updateImage(file: File | null) {
    if (imagePreview) URL.revokeObjectURL(imagePreview)

    if (file && !file.type.startsWith('image/')) {
      setError('Only image files can be uploaded.')
      setImage(null)
      setImagePreview('')
      return
    }

    setError('')
    setImage(file)
    setImagePreview(file ? URL.createObjectURL(file) : '')
  }

  async function saveBranch() {
    setSaving(true)
    setError('')

    try {
      const formData = new FormData()
      Object.entries(form).forEach(([key, value]) => formData.set(key, value))
      if (image) formData.set('image', image)

      const response = await fetch('/api/branches', {
        body: formData,
        method: 'POST',
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(data?.message || 'Failed to add branch')
      }

      router.push('/branches/index?success=branch_created')
      router.refresh()
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to add branch'
      setError(message)
      showErrorToast({ title: 'Save Failed', description: message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="grid gap-4 p-5 md:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault()
        void saveBranch()
      }}
    >
      {error ? (
        <p className="rounded border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#be123c] md:col-span-2">
          {error}
        </p>
      ) : null}

      <FormInput
        label="Branch ID"
        onChange={(value) => updateForm('branch_id', value)}
        required
        value={form.branch_id}
      />
      <label className="flex flex-col gap-2 text-sm font-semibold text-[#40516a]">
        Branch Image
        <div className="flex items-center gap-3">
          {imagePreview ? (
            <Image
              alt="Branch image preview"
              className="h-20 w-28 rounded border border-[#d9e0e7] object-cover"
              height={80}
              src={imagePreview}
              unoptimized
              width={112}
            />
          ) : null}
          <input
            accept="image/*"
            className="block w-full text-sm font-normal file:mr-3 file:rounded file:border-0 file:bg-[#287f71] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
            onChange={(event) => updateImage(event.target.files?.[0] || null)}
            type="file"
          />
        </div>
        <span className="text-xs font-normal text-[#667085]">
          Images only, up to 10 MB. Saved as {form.branch_id.trim().toLowerCase() || 'branch-id'}
          .webp.
        </span>
      </label>
      <FormInput
        label="Branch Name"
        onChange={(value) => updateForm('branch_name', value)}
        required
        value={form.branch_name}
      />
      <FormInput label="Area" onChange={(value) => updateForm('area', value)} value={form.area} />
      <FormInput label="City" onChange={(value) => updateForm('city', value)} value={form.city} />
      <FormInput
        label="State"
        onChange={(value) => updateForm('state', value)}
        value={form.state}
      />
      <FormInput
        label="Pincode"
        onChange={(value) => updateForm('pincode', value)}
        value={form.pincode}
      />
      <FormInput
        label="Timings"
        onChange={(value) => updateForm('timings', value)}
        value={form.timings}
      />
      <FormInput
        label="Latitude"
        max="90"
        min="-90"
        onChange={(value) => updateForm('latitude', value)}
        step="any"
        type="number"
        value={form.latitude}
      />
      <FormInput
        label="Longitude"
        max="180"
        min="-180"
        onChange={(value) => updateForm('longitude', value)}
        step="any"
        type="number"
        value={form.longitude}
      />
      <FormInput label="URL" onChange={(value) => updateForm('url', value)} value={form.url} />

      <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
        Status
        <select
          className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
          onChange={(event) => updateForm('status', event.target.value)}
          value={form.status}
        >
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
      </label>

      <FormTextarea
        label="Address"
        onChange={(value) => updateForm('addressline', value)}
        value={form.addressline}
      />
      <FormTextarea
        label="Meta Title"
        onChange={(value) => updateForm('meta_title', value)}
        value={form.meta_title}
      />

      <div className="flex flex-col gap-1 text-sm font-semibold text-[#40516a] md:col-span-2">
        <span>Meta Keyword</span>
        <textarea
          className="min-h-20 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
          onChange={(event) => updateForm('meta_keyword', event.target.value)}
          value={form.meta_keyword}
        />
        <div className="rounded border border-[#cfd8e3] bg-white px-3 py-2">
          <KeywordBadges value={form.meta_keyword} />
        </div>
      </div>

      <FormTextarea
        label="Meta Description"
        onChange={(value) => updateForm('meta_description', value)}
        value={form.meta_description}
      />

      <div className="flex justify-end gap-2 border-t border-[#dde3ea] pt-4 md:col-span-2">
        <button
          className="rounded border border-[#d9e0e7] px-4 py-2 text-sm font-semibold text-[#40516a]"
          onClick={() => router.push('/branches/index')}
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

function FormInput({
  label,
  max,
  min,
  onChange,
  required = false,
  step,
  type = 'text',
  value,
}: {
  label: string
  max?: string
  min?: string
  onChange: (value: string) => void
  required?: boolean
  step?: string
  type?: 'number' | 'text'
  value: string
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
      {label}
      <input
        className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        max={max}
        min={min}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        step={step}
        type={type}
        value={value}
      />
    </label>
  )
}

function FormTextarea({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: string) => void
  value: string
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a] md:col-span-2">
      {label}
      <textarea
        className="min-h-20 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  )
}
