'use client'

import { ImageUp, PackagePlus, X } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import type { GoldRates } from '@/lib/goldRates'
import { showErrorToast } from '@/lib/appToast'
import {
  calculateAutoProductRate,
  getAutoPuritySelectValue,
  getCategoryById,
  isAutoPricedGoldCategory,
  normalizePurity,
  sanitizeDecimalInput,
} from '@/lib/productPricing'

export type ProductGoldCategory = {
  id: number
  name: string
}

type ProductForm = {
  description: string
  goldcategory_id: string
  gram: string
  name: string
  purity: string
  rate: string
}

const initialForm: ProductForm = {
  description: '',
  goldcategory_id: '',
  gram: '',
  name: '',
  purity: '',
  rate: '',
}

export function CreateProductForm({
  categories,
  goldRates,
}: {
  categories: ProductGoldCategory[]
  goldRates: GoldRates
}) {
  const router = useRouter()
  const [form, setForm] = useState<ProductForm>({
    ...initialForm,
    goldcategory_id: categories[0]?.id ? String(categories[0].id) : '',
  })
  const [image, setImage] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const selectedCategory = getCategoryById(categories, form.goldcategory_id)
  const isAutoPricedCategory = selectedCategory
    ? isAutoPricedGoldCategory(selectedCategory.name)
    : false
  const calculatedRate = calculateAutoProductRate({
    categoryName: selectedCategory?.name || '',
    gram: form.gram,
    purity: form.purity,
    rates: goldRates,
  })

  const imagePreview = useMemo(() => (image ? URL.createObjectURL(image) : ''), [image])

  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  function updateForm(key: keyof ProductForm, value: string) {
    setForm((currentForm) => ({ ...currentForm, [key]: value }))
  }

  function updateCategory(value: string) {
    const category = getCategoryById(categories, value)
    const isAutoPriced = category ? isAutoPricedGoldCategory(category.name) : false

    setForm((currentForm) => ({
      ...currentForm,
      goldcategory_id: value,
      purity: isAutoPriced ? normalizePurity(currentForm.purity) : currentForm.purity,
      rate: isAutoPriced ? '' : currentForm.rate,
    }))
  }

  async function saveProduct() {
    setSaving(true)
    setError('')

    try {
      const rate = isAutoPricedCategory ? calculatedRate : form.rate

      if (isAutoPricedCategory && !rate) {
        throw new Error('Choose 22K or 24K purity and enter valid grams to calculate the product rate.')
      }

      const body = new FormData()
      body.append('name', form.name)
      body.append('goldcategory_id', form.goldcategory_id)
      body.append('purity', isAutoPricedCategory ? normalizePurity(form.purity) : form.purity)
      body.append('gram', form.gram)
      body.append('description', form.description)
      body.append('rate', rate)

      if (image) {
        body.append('image', image)
      }

      const response = await fetch('/api/product', {
        body,
        method: 'POST',
      })
      const data = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to store product')
      }

      router.push('/product/index?success=product_created')
      router.refresh()
      setForm({
            ...initialForm,
            goldcategory_id: categories[0]?.id ? String(categories[0].id) : '',
      })
      setImage(null)
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Failed to store product'
      setError(message)
      showErrorToast({ title: 'Save Failed', description: message })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_320px]"
      onSubmit={(event) => {
        event.preventDefault()
        void saveProduct()
      }}
    >
      {error ? (
        <p className="rounded border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#be123c] lg:col-span-2">
          {error}
        </p>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <FormInput
          label="Product Name"
          onChange={(value) => updateForm('name', value)}
          placeholder="22K Gold Coin"
          required
          value={form.name}
        />

        <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
          Gold Category
          <select
            className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
            onChange={(event) => updateCategory(event.target.value)}
            required
            value={form.goldcategory_id}
          >
            {categories.length ? null : <option value="">No categories found</option>}
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <div className="grid gap-4 md:col-span-2 xl:grid-cols-3">
          {isAutoPricedCategory ? (
            <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
              Purity
              <select
                className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                onChange={(event) => updateForm('purity', event.target.value)}
                required
                value={getAutoPuritySelectValue(form.purity)}
              >
                <option value="">Select purity</option>
                <option value="22K">22K</option>
                <option value="24K">24K</option>
              </select>
            </label>
          ) : (
            <FormInput
              label="Purity"
              onChange={(value) => updateForm('purity', value)}
              placeholder="Diamond / custom purity"
              required
              value={form.purity}
            />
          )}
          <FormInput
            inputMode="decimal"
            label="Gram"
            onChange={(value) => updateForm('gram', sanitizeDecimalInput(value))}
            placeholder="12"
            required
            value={form.gram}
          />
          {isAutoPricedCategory ? (
            <div className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
              Calculated Rate
              <div className="flex h-10 items-center rounded border border-[#cfd8e3] bg-[#f8fafb] px-3 text-sm font-bold text-[#287f71]">
                {calculatedRate || 'Select purity and grams'}
              </div>
              <span className="text-xs font-normal text-[#667085]">
                22K: {goldRates.rate22k}/g · 24K: {goldRates.rate24k}/g
              </span>
            </div>
          ) : (
            <FormInput
              inputMode="decimal"
              label="Product Rate"
              onChange={(value) => updateForm('rate', value)}
              placeholder="65000"
              required
              value={form.rate}
            />
          )}
        </div>

        <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a] md:col-span-2">
          Description
          <textarea
            className="min-h-32 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
            onChange={(event) => updateForm('description', event.target.value)}
            placeholder="Product details, weight options, and selling notes"
            required
            value={form.description}
          />
        </label>
      </div>

      <aside className="rounded border border-[#dde3ea] bg-[#f8fafb] p-4">
        <p className="mb-3 text-sm font-bold text-[#40516a]">Product Image</p>
        <label className="flex min-h-56 cursor-pointer flex-col items-center justify-center rounded border border-dashed border-[#b8c3cf] bg-white px-4 text-center text-sm text-[#667085]">
          {imagePreview ? (
            <Image
              alt="Product preview"
              className="h-44 w-full rounded object-cover"
              height={176}
              src={imagePreview}
              unoptimized
              width={288}
            />
          ) : (
            <>
              <ImageUp className="mb-3 h-9 w-9 text-[#287f71]" strokeWidth={1.7} />
              <span className="font-semibold text-[#40516a]">Upload product image</span>
              <span className="mt-1 text-xs">JPG, PNG, or WebP up to 5 MB</span>
            </>
          )}
          <input
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => setImage(event.target.files?.[0] ?? null)}
            required={!image}
            type="file"
          />
        </label>

        {image ? (
          <button
            className="mt-3 inline-flex items-center gap-2 rounded border border-[#d9e0e7] px-3 py-2 text-sm font-semibold text-[#40516a]"
            onClick={() => setImage(null)}
            type="button"
          >
            <X className="h-4 w-4" />
            Remove image
          </button>
        ) : null}
      </aside>

      <div className="flex justify-end gap-2 border-t border-[#dde3ea] pt-4 lg:col-span-2">
        <button
          className="rounded border border-[#d9e0e7] px-4 py-2 text-sm font-semibold text-[#40516a]"
          onClick={() => router.push('/dashboard/index')}
          type="button"
        >
          Cancel
        </button>
        <button
          className="inline-flex items-center gap-2 rounded bg-[#287f71] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          disabled={saving || !categories.length}
          type="submit"
        >
          <PackagePlus className="h-4 w-4" />
          {saving ? 'Storing...' : 'Store Product'}
        </button>
      </div>
    </form>
  )
}

function FormInput({
  inputMode,
  label,
  onChange,
  placeholder,
  required = false,
  value,
}: {
  inputMode?: 'decimal'
  label: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  value: string
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
      {label}
      <input
        className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        value={value}
      />
    </label>
  )
}
