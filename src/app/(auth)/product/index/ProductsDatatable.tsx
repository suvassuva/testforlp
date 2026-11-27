'use client'

import { Copy, Pencil, Printer, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import { hasAdminPermission, type AdminRole } from '@/lib/adminPermissions'
import type { GoldRates } from '@/lib/goldRates'
import {
  calculateAutoProductRate,
  formatGramLabel,
  getAutoPuritySelectValue,
  getCategoryById,
  isAutoPricedGoldCategory,
  normalizePurity,
  sanitizeDecimalInput,
} from '@/lib/productPricing'

export type ProductCategoryOption = {
  id: number
  name: string
}

export type ProductRow = {
  created_at: string
  description: string
  goldcategory_id: number
  goldcategory_name: string
  gram: string
  id: number
  image: string
  name: string
  product_slug: string
  purity: string
  rate: string
  status: number
  updated_at: string
}

type ProductForm = {
  description: string
  goldcategory_id: string
  gram: string
  name: string
  purity: string
  rate: string
  status: string
}

type SortKey = 'id' | 'name' | 'goldcategory_name' | 'purity' | 'gram' | 'rate' | 'status'
type SortDirection = 'asc' | 'desc'

const pageSize = 10

function getStockStatusLabel(status: number) {
  return status === 1 ? 'Stock' : 'Out of Stock'
}

export function ProductsDatatable({
  categories,
  goldRates,
  permissions,
  role,
  rows,
}: {
  categories: ProductCategoryOption[]
  goldRates: GoldRates
  permissions?: readonly string[] | null
  role?: AdminRole | null
  rows: ProductRow[]
}) {
  const [tableRows, setTableRows] = useState(rows)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey>('id')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [editingRow, setEditingRow] = useState<ProductRow | null>(null)
  const [form, setForm] = useState<ProductForm | null>(null)
  const [image, setImage] = useState<File | null>(null)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const selectedEditCategory = form ? getCategoryById(categories, form.goldcategory_id) : undefined
  const isEditingAutoPricedCategory = selectedEditCategory
    ? isAutoPricedGoldCategory(selectedEditCategory.name)
    : false
  const calculatedEditRate =
    form && selectedEditCategory
      ? calculateAutoProductRate({
          categoryName: selectedEditCategory.name,
          gram: form.gram,
          purity: form.purity,
          rates: goldRates,
        })
      : ''
  const canAdd = hasAdminPermission({ permission: 'product_create', permissions, role })
  const canEdit = hasAdminPermission({ permission: 'product_edit', permissions, role })
  const canDelete = hasAdminPermission({ permission: 'product_delete', permissions, role })
  const canToggleStatus = hasAdminPermission({ permission: 'product_status', permissions, role })
  const canUseActions = canEdit || canDelete || canToggleStatus

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const searched = query
      ? tableRows.filter((row) =>
          [
            row.id,
            row.name,
            row.product_slug,
            row.goldcategory_name,
            row.purity,
            row.gram,
            row.rate,
            getStockStatusLabel(row.status),
            row.description,
          ]
            .join(' ')
            .toLowerCase()
            .includes(query),
        )
      : tableRows

    return [...searched].sort((first, second) => {
      const firstValue = first[sortKey]
      const secondValue = second[sortKey]

      if (typeof firstValue === 'number' && typeof secondValue === 'number') {
        return sortDirection === 'asc' ? firstValue - secondValue : secondValue - firstValue
      }

      return sortDirection === 'asc'
        ? String(firstValue).localeCompare(String(secondValue))
        : String(secondValue).localeCompare(String(firstValue))
    })
  }, [tableRows, search, sortDirection, sortKey])

  const totalPages = Math.max(Math.ceil(filteredRows.length / pageSize), 1)
  const currentPage = Math.min(page, totalPages)
  const pageRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const start = filteredRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const end = Math.min(currentPage * pageSize, filteredRows.length)

  function updateSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  function openEditModal(row: ProductRow) {
    setEditingRow(row)
    setForm({
      description: row.description,
      goldcategory_id: String(row.goldcategory_id),
      gram: row.gram,
      name: row.name,
      purity: row.purity,
      rate: row.rate,
      status: String(row.status),
    })
    setImage(null)
    setError('')
  }

  function closeEditModal() {
    setEditingRow(null)
    setForm(null)
    setImage(null)
    setError('')
  }

  function updateForm(key: keyof ProductForm, value: string) {
    setForm((currentForm) => (currentForm ? { ...currentForm, [key]: value } : currentForm))
  }

  function updateEditCategory(value: string) {
    const category = getCategoryById(categories, value)
    const isAutoPriced = category ? isAutoPricedGoldCategory(category.name) : false

    setForm((currentForm) =>
      currentForm
        ? {
            ...currentForm,
            goldcategory_id: value,
            purity: isAutoPriced ? normalizePurity(currentForm.purity) : currentForm.purity,
            rate: isAutoPriced ? '' : currentForm.rate,
          }
        : currentForm,
    )
  }

  async function copyRows() {
    const text = [
      ['SL No', 'Name', 'Slug', 'Category', 'Purity', 'Gram', 'Rate', 'Status'].join('\t'),
      ...filteredRows.map((row, index) =>
        [
          index + 1,
          row.name,
          row.product_slug,
          row.goldcategory_name,
          row.purity,
          row.gram,
          row.rate,
          getStockStatusLabel(row.status),
        ].join('\t'),
      ),
    ].join('\n')

    await navigator.clipboard.writeText(text)
  }

  async function saveProduct() {
    if (!editingRow || !form) return

    setSavingId(editingRow.id)
    setError('')

    try {
      const rate = isEditingAutoPricedCategory ? calculatedEditRate : form.rate

      if (isEditingAutoPricedCategory && !rate) {
        throw new Error('Choose 22K or 24K purity and enter valid grams to calculate the product rate.')
      }

      const body = new FormData()
      body.append('name', form.name)
      body.append('goldcategory_id', form.goldcategory_id)
      body.append('purity', isEditingAutoPricedCategory ? normalizePurity(form.purity) : form.purity)
      body.append('gram', form.gram)
      body.append('description', form.description)
      body.append('rate', rate)
      body.append('status', form.status)

      if (image) {
        body.append('image', image)
      }

      const response = await fetch(`/api/product/${editingRow.id}`, {
        body,
        method: 'PATCH',
      })
      const data = (await response.json().catch(() => null)) as (ProductRow & { message?: string }) | null

      if (!response.ok || !data) {
        throw new Error(data?.message || 'Could not update product')
      }

      setTableRows((currentRows) =>
        currentRows.map((currentRow) => (currentRow.id === editingRow.id ? data : currentRow)),
      )
      showSuccessToast({
        title: 'Success',
        description: `Product ${data.name} updated successfully.`,
      })
      closeEditModal()
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not update product'
      setError(message)
      showErrorToast({ title: 'Update Failed', description: message })
    } finally {
      setSavingId(null)
    }
  }

  async function deleteProduct(row: ProductRow) {
    const confirmed = window.confirm(`Delete product ${row.name}?`)

    if (!confirmed) return

    setDeletingId(row.id)

    try {
      const response = await fetch(`/api/product/${row.id}`, {
        method: 'DELETE',
      })
      const data = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        throw new Error(data?.message || 'Could not delete product')
      }

      setTableRows((currentRows) => currentRows.filter((currentRow) => currentRow.id !== row.id))
      showSuccessToast({
        title: 'Success',
        description: `Product ${row.name} deleted successfully.`,
      })
    } catch (caughtError) {
      showErrorToast({
        title: 'Delete Failed',
        description: caughtError instanceof Error ? caughtError.message : 'Could not delete product',
      })
    } finally {
      setDeletingId(null)
    }
  }

  async function toggleStatus(row: ProductRow) {
    setTogglingId(row.id)

    try {
      const response = await fetch(`/api/product/${row.id}/status`, {
        body: JSON.stringify({ status: row.status === 1 ? 0 : 1 }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'PATCH',
      })
      const data = (await response.json().catch(() => null)) as (ProductRow & { message?: string }) | null

      if (!response.ok || !data) {
        throw new Error(data?.message || 'Could not update product status')
      }

      setTableRows((currentRows) =>
        currentRows.map((currentRow) => (currentRow.id === row.id ? data : currentRow)),
      )
      showSuccessToast({
        title: 'Success',
        description: `Product ${row.name} marked ${getStockStatusLabel(data.status)}.`,
      })
    } catch (caughtError) {
      showErrorToast({
        title: 'Status Update Failed',
        description: caughtError instanceof Error ? caughtError.message : 'Could not update product status',
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="p-5">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {canAdd ? (
            <Link
              className="inline-flex h-10 items-center rounded bg-[#287f71] px-4 text-sm font-semibold text-white transition hover:bg-[#226c60]"
              href="/product/create"
            >
              Add Product
            </Link>
          ) : null}
          <button
            className="inline-flex h-10 items-center gap-2 rounded-l bg-[#963b68] px-4 text-sm font-medium text-white transition hover:bg-[#823158]"
            onClick={() => void copyRows()}
            type="button"
          >
            <Copy className="h-4 w-4" />
            Copy
          </button>
          <button
            className="inline-flex h-10 items-center gap-2 rounded-r bg-[#963b68] px-4 text-sm font-medium text-white transition hover:bg-[#823158]"
            onClick={() => window.print()}
            type="button"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-[#40516a]">
          Search:
          <input
            className="h-9 w-52 rounded border border-[#cfd8e3] px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
            onChange={(event) => updateSearch(event.target.value)}
            type="search"
            value={search}
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] border-collapse border border-[#d9e0e7] text-sm text-black">
          <thead>
            <tr>
              <th className="w-20 border border-[#d9e0e7] bg-white px-2 py-3 text-right font-bold">
                SL No
              </th>
              <th className="w-24 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                Image
              </th>
              <SortableHeader label="Name" onSort={() => toggleSort('name')} sortDirection={sortDirection} sorted={sortKey === 'name'} />
              <th className="border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold">Slug</th>
              <SortableHeader label="Category" onSort={() => toggleSort('goldcategory_name')} sortDirection={sortDirection} sorted={sortKey === 'goldcategory_name'} />
              <SortableHeader label="Purity" onSort={() => toggleSort('purity')} sortDirection={sortDirection} sorted={sortKey === 'purity'} width="w-28" />
              <SortableHeader align="right" label="Gram" onSort={() => toggleSort('gram')} sortDirection={sortDirection} sorted={sortKey === 'gram'} width="w-24" />
              <SortableHeader align="right" label="Rate" onSort={() => toggleSort('rate')} sortDirection={sortDirection} sorted={sortKey === 'rate'} width="w-28" />
              <SortableHeader label="Status" onSort={() => toggleSort('status')} sortDirection={sortDirection} sorted={sortKey === 'status'} width="w-28" />
              {canUseActions ? (
                <th className="w-36 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                  Actions
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {pageRows.length > 0 ? (
              pageRows.map((row, index) => (
                <tr className="odd:bg-white even:bg-[#fafafa]" key={row.id}>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-right">
                    {(currentPage - 1) * pageSize + index + 1}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-2">
                    <div className="relative mx-auto h-14 w-14 overflow-hidden rounded border border-[#dde3ea] bg-[#f8fafb]">
                      {row.image ? (
                        <Image alt={row.name} className="object-cover" fill sizes="56px" src={row.image} />
                      ) : null}
                    </div>
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-2 font-medium">{row.name}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-[#536173]">{row.product_slug}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.goldcategory_name}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.purity}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-right">
                    {row.gram ? formatGramLabel(row.gram) : ''}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-right">{row.rate}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-center">
                    <span
                      className={`inline-flex h-8 items-center rounded-full px-3 text-xs font-semibold ${
                        row.status === 1
                          ? 'border border-[#c8e5df] bg-[#e6f3f0] text-[#188575]'
                          : 'border border-[#fecdd3] bg-[#fff1f2] text-[#be123c]'
                      }`}
                    >
                      {getStockStatusLabel(row.status)}
                    </span>
                  </td>
                  {canUseActions ? (
                    <td className="border border-[#d9e0e7] px-2 py-2">
                      <div className="flex justify-center gap-2">
                        {canToggleStatus ? (
                          <button
                            className={`inline-flex h-8 w-8 items-center justify-center rounded border transition disabled:opacity-60 ${
                              row.status === 1
                                ? 'border-[#fecdd3] bg-[#fff1f2] text-[#e11d48] hover:bg-[#ffe4e6]'
                                : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#16a34a] hover:bg-[#dcfce7]'
                            }`}
                            disabled={togglingId === row.id}
                            onClick={() => void toggleStatus(row)}
                            title={row.status === 1 ? 'Mark out of stock' : 'Mark in stock'}
                            type="button"
                          >
                            {row.status === 1 ? (
                              <ThumbsDown className="h-4 w-4" />
                            ) : (
                              <ThumbsUp className="h-4 w-4" />
                            )}
                          </button>
                        ) : null}
                        {canEdit ? (
                          <button
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#bfdbfe] bg-[#eff6ff] text-[#2563eb] transition hover:bg-[#dbeafe]"
                            onClick={() => openEditModal(row)}
                            title="Edit product"
                            type="button"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#fecdd3] bg-[#fff1f2] text-[#e11d48] transition hover:bg-[#ffe4e6] disabled:opacity-60"
                            disabled={deletingId === row.id}
                            onClick={() => void deleteProduct(row)}
                            title="Delete product"
                            type="button"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  ) : null}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  className="border border-[#d9e0e7] px-3 py-8 text-center text-[#64748b]"
                  colSpan={canUseActions ? 10 : 9}
                >
                  No products found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-1 flex flex-col justify-between gap-2 text-sm text-[#40516a] md:flex-row md:items-center">
        <p>
          Showing {start} to {end} of {filteredRows.length} entries
        </p>

        <div className="flex flex-wrap">
          <button
            className="h-9 rounded-l border border-[#d9e0e7] px-3 text-[#6b778a] disabled:bg-[#f8fafc] disabled:text-[#9aa5b1]"
            disabled={currentPage === 1}
            onClick={() => setPage((value) => Math.max(value - 1, 1))}
            type="button"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
            <button
              className={`h-9 border border-l-0 border-[#d9e0e7] px-3 ${
                pageNumber === currentPage ? 'bg-[#287f71] text-white' : 'bg-white text-[#40516a]'
              }`}
              key={pageNumber}
              onClick={() => setPage(pageNumber)}
              type="button"
            >
              {pageNumber}
            </button>
          ))}
          <button
            className="h-9 rounded-r border border-l-0 border-[#d9e0e7] px-3 text-[#6b778a] disabled:bg-[#f8fafc] disabled:text-[#9aa5b1]"
            disabled={currentPage === totalPages}
            onClick={() => setPage((value) => Math.min(value + 1, totalPages))}
            type="button"
          >
            Next
          </button>
        </div>
      </div>

      {editingRow && form ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <section className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded bg-white shadow-[0_24px_60px_rgba(15,23,42,0.24)]">
            <div className="flex items-center justify-between border-b border-[#dde3ea] px-5 py-4">
              <h2 className="text-base font-bold text-[#40516a]">Edit Product</h2>
              <button
                className="inline-flex h-8 w-8 items-center justify-center rounded text-[#667085] hover:bg-[#f2f5f8]"
                onClick={closeEditModal}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              className="grid gap-4 p-5 md:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault()
                void saveProduct()
              }}
            >
              {error ? (
                <p className="rounded border border-[#fecdd3] bg-[#fff1f2] px-3 py-2 text-sm text-[#be123c] md:col-span-2">
                  {error}
                </p>
              ) : null}

              <FormInput label="Product Name" onChange={(value) => updateForm('name', value)} required value={form.name} />

              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                Gold Category
                <select
                  className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                  onChange={(event) => updateEditCategory(event.target.value)}
                  required
                  value={form.goldcategory_id}
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid gap-4 md:col-span-2 md:grid-cols-3">
                {isEditingAutoPricedCategory ? (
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
                  <FormInput label="Purity" onChange={(value) => updateForm('purity', value)} required value={form.purity} />
                )}
                <FormInput
                  inputMode="decimal"
                  label="Gram"
                  onChange={(value) => updateForm('gram', sanitizeDecimalInput(value))}
                  required
                  value={form.gram}
                />
                {isEditingAutoPricedCategory ? (
                  <div className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                    Calculated Rate
                    <div className="flex h-10 items-center rounded border border-[#cfd8e3] bg-[#f8fafb] px-3 text-sm font-bold text-[#287f71]">
                      {calculatedEditRate || 'Select purity and grams'}
                    </div>
                    <span className="text-xs font-normal text-[#667085]">
                      22K: {goldRates.rate22k}/g · 24K: {goldRates.rate24k}/g
                    </span>
                  </div>
                ) : (
                  <FormInput inputMode="decimal" label="Product Rate" onChange={(value) => updateForm('rate', value)} required value={form.rate} />
                )}
              </div>

              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                Status
                <select
                  className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                  onChange={(event) => updateForm('status', event.target.value)}
                  value={form.status}
                >
                  <option value="1">Stock</option>
                  <option value="0">Out of Stock</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                Replace Image
                <input
                  accept="image/jpeg,image/png,image/webp"
                  className="h-10 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                  onChange={(event) => setImage(event.target.files?.[0] ?? null)}
                  type="file"
                />
              </label>

              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a] md:col-span-2">
                Description
                <textarea
                  className="min-h-28 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                  onChange={(event) => updateForm('description', event.target.value)}
                  required
                  value={form.description}
                />
              </label>

              <div className="flex justify-end gap-2 border-t border-[#dde3ea] pt-4 md:col-span-2">
                <button
                  className="rounded border border-[#d9e0e7] px-4 py-2 text-sm font-semibold text-[#40516a]"
                  onClick={closeEditModal}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="rounded bg-[#287f71] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  disabled={savingId === editingRow.id}
                  type="submit"
                >
                  {savingId === editingRow.id ? 'Updating...' : 'Update Product'}
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  )
}

function SortableHeader({
  align,
  label,
  onSort,
  sortDirection,
  sorted,
  width,
}: {
  align?: 'right'
  label: string
  onSort: () => void
  sortDirection: SortDirection
  sorted: boolean
  width?: string
}) {
  return (
    <th className={`${width ?? ''} border border-[#d9e0e7] bg-white px-2 py-3 font-bold ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <button
        className={`flex w-full items-center justify-between gap-3 ${align === 'right' ? 'text-right' : 'text-left'}`}
        onClick={onSort}
        type="button"
      >
        <span>{label}</span>
        <span className="flex flex-col text-[10px] leading-3 text-[#cfd3d8]">
          <span className={sorted && sortDirection === 'asc' ? 'text-[#6b7280]' : ''}>▲</span>
          <span className={sorted && sortDirection === 'desc' ? 'text-[#6b7280]' : ''}>▼</span>
        </span>
      </button>
    </th>
  )
}

function FormInput({
  inputMode,
  label,
  onChange,
  required = false,
  value,
}: {
  inputMode?: 'decimal'
  label: string
  onChange: (value: string) => void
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
        required={required}
        value={value}
      />
    </label>
  )
}
