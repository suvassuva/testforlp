'use client'

import { useMemo, useState } from 'react'
import { Coins, Copy, Gem, Pencil, Plus, Printer, RectangleHorizontal, Trash2, X } from 'lucide-react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import { hasAdminPermission, type AdminRole } from '@/lib/adminPermissions'

export type GoldCategoryRow = {
  id: number
  name: string
  icon: string
}

type GoldCategoryForm = {
  icon: string
  name: string
}

type SortDirection = 'asc' | 'desc'

const pageSize = 10
const emptyForm: GoldCategoryForm = {
  icon: '',
  name: '',
}

export function GoldCategoriesDatatable({
  permissions,
  role,
  rows,
}: {
  permissions?: readonly string[] | null
  role?: AdminRole | null
  rows: GoldCategoryRow[]
}) {
  const [tableRows, setTableRows] = useState(rows)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [editingRow, setEditingRow] = useState<GoldCategoryRow | null>(null)
  const [form, setForm] = useState<GoldCategoryForm>(emptyForm)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const canAdd = hasAdminPermission({ permission: 'goldcategories_add', permissions, role })
  const canEdit = hasAdminPermission({ permission: 'goldcategories_edit', permissions, role })
  const canDelete = hasAdminPermission({ permission: 'goldcategories_delete', permissions, role })
  const canUseActions = canEdit || canDelete

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const searched = query
      ? tableRows.filter((row) => [row.id, row.name, row.icon].join(' ').toLowerCase().includes(query))
      : tableRows

    return [...searched].sort((first, second) =>
      sortDirection === 'asc'
        ? first.name.localeCompare(second.name)
        : second.name.localeCompare(first.name),
    )
  }, [tableRows, search, sortDirection])

  const totalPages = Math.max(Math.ceil(filteredRows.length / pageSize), 1)
  const currentPage = Math.min(page, totalPages)
  const pageRows = filteredRows.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const start = filteredRows.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const end = Math.min(currentPage * pageSize, filteredRows.length)

  function updateSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function openCreateModal() {
    setEditingRow(null)
    setForm(emptyForm)
    setError('')
    setModalOpen(true)
  }

  function openEditModal(row: GoldCategoryRow) {
    setEditingRow(row)
    setForm({ icon: row.icon, name: row.name })
    setError('')
    setModalOpen(true)
  }

  function closeModal() {
    setModalOpen(false)
    setEditingRow(null)
    setForm(emptyForm)
    setError('')
  }

  async function copyRows() {
    const text = [
      ['SL No', 'Gold Category Name', 'Icon'].join('\t'),
      ...filteredRows.map((row, index) => [index + 1, row.name, row.icon || '-'].join('\t')),
    ].join('\n')

    await navigator.clipboard.writeText(text)
  }

  async function saveGoldCategory() {
    setSaving(true)
    setError('')

    try {
      const response = await fetch(
        editingRow ? `/api/goldcategories/${editingRow.id}` : '/api/goldcategories',
        {
          body: JSON.stringify(form),
          headers: {
            'Content-Type': 'application/json',
          },
          method: editingRow ? 'PATCH' : 'POST',
        },
      )
      const data = (await response.json().catch(() => null)) as
        | (GoldCategoryRow & { message?: string })
        | null

      if (!response.ok || !data) {
        throw new Error(data?.message || 'Could not save gold category')
      }

      setTableRows((currentRows) => {
        if (!editingRow) {
          return [...currentRows, data].sort((first, second) => first.name.localeCompare(second.name))
        }

        return currentRows.map((row) => (row.id === editingRow.id ? data : row))
      })
      showSuccessToast({
        title: 'Success',
        description: editingRow
          ? `Gold category ${data.name} updated successfully.`
          : `Gold category ${data.name} added successfully.`,
      })
      closeModal()
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Could not save gold category'
      setError(message)
      showErrorToast({ title: 'Save Failed', description: message })
    } finally {
      setSaving(false)
    }
  }

  async function deleteGoldCategory(row: GoldCategoryRow) {
    const confirmed = window.confirm(`Delete gold category ${row.name}?`)

    if (!confirmed) return

    setDeletingId(row.id)

    try {
      const response = await fetch(`/api/goldcategories/${row.id}`, {
        method: 'DELETE',
      })
      const data = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        throw new Error(data?.message || 'Could not delete gold category')
      }

      setTableRows((currentRows) => currentRows.filter((currentRow) => currentRow.id !== row.id))
      showSuccessToast({
        title: 'Success',
        description: `Gold category ${row.name} deleted successfully.`,
      })
    } catch (caughtError) {
      showErrorToast({
        title: 'Delete Failed',
        description: caughtError instanceof Error ? caughtError.message : 'Could not delete gold category',
      })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="p-5">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {canAdd ? (
            <button
              className="inline-flex h-10 items-center gap-2 rounded bg-[#287f71] px-4 text-sm font-semibold text-white transition hover:bg-[#226c60]"
              onClick={openCreateModal}
              type="button"
            >
              <Plus className="h-4 w-4" />
              Add Gold Category
            </button>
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
        <table className="min-w-[680px] w-full border-collapse border border-[#d9e0e7] text-sm text-black">
          <thead>
            <tr>
              <th className="w-24 border border-[#d9e0e7] bg-white px-2 py-3 text-right font-bold">
                SL No
              </th>
              <th className="border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold">
                <button
                  className="flex w-full items-center justify-between gap-3 text-left"
                  onClick={() => setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'))}
                  type="button"
                >
                  <span>Gold Category Name</span>
                  <span className="flex flex-col text-[10px] leading-3 text-[#cfd3d8]">
                    <span className={sortDirection === 'asc' ? 'text-[#6b7280]' : ''}>▲</span>
                    <span className={sortDirection === 'desc' ? 'text-[#6b7280]' : ''}>▼</span>
                  </span>
                </button>
              </th>
              <th className="w-32 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                Icon
              </th>
              {canUseActions ? (
                <th className="w-28 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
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
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.name}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-center">
                    <IconPreview value={row.icon} />
                  </td>
                  {canUseActions ? (
                    <td className="border border-[#d9e0e7] px-2 py-2">
                      <div className="flex justify-center gap-2">
                        {canEdit ? (
                          <button
                            className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#287f71] text-white transition hover:bg-[#226c60]"
                            onClick={() => openEditModal(row)}
                            title="Edit gold category"
                            type="button"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#a80e15] text-white transition hover:bg-[#870b11] disabled:opacity-60"
                            disabled={deletingId === row.id}
                            onClick={() => void deleteGoldCategory(row)}
                            title="Delete gold category"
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
                  colSpan={canUseActions ? 4 : 3}
                >
                  No gold categories found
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

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
          <section className="w-full max-w-md rounded bg-white shadow-[0_24px_60px_rgba(15,23,42,0.24)]">
            <div className="flex items-center justify-between border-b border-[#dde3ea] px-5 py-4">
              <h2 className="text-base font-bold text-[#40516a]">
                {editingRow ? 'Edit Gold Category' : 'Add Gold Category'}
              </h2>
              <button
                className="inline-flex h-8 w-8 items-center justify-center rounded text-[#667085] hover:bg-[#f2f5f8]"
                onClick={closeModal}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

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
                  onChange={(event) => setForm((currentForm) => ({ ...currentForm, name: event.target.value }))}
                  placeholder="Gold Jewellery"
                  required
                  value={form.name}
                />
              </label>

              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                Icon Class or SVG
                <textarea
                  className="min-h-24 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                  onChange={(event) => setForm((currentForm) => ({ ...currentForm, icon: event.target.value }))}
                  placeholder="lucide lucide-gem h-4 w-4 or paste full SVG"
                  value={form.icon}
                />
              </label>

              <div className="flex justify-end gap-2 border-t border-[#dde3ea] pt-4">
                <button
                  className="rounded border border-[#d9e0e7] px-4 py-2 text-sm font-semibold text-[#40516a]"
                  onClick={closeModal}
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
          </section>
        </div>
      ) : null}
    </div>
  )
}

function IconPreview({ value }: { value: string }) {
  const iconValue = value.trim()

  if (!iconValue) return <>-</>

  if (iconValue.startsWith('<svg')) {
    return (
      <span
        className="inline-flex h-6 w-6 items-center justify-center text-[#667085] [&_svg]:h-4 [&_svg]:w-4"
        dangerouslySetInnerHTML={{ __html: sanitizeSvg(iconValue) }}
        title={iconValue}
      />
    )
  }

  if (iconValue.includes('lucide-gem')) {
    return <Gem aria-label={iconValue} className="mx-auto h-4 w-4 text-[#667085]" />
  }

  if (iconValue.includes('lucide-coins')) {
    return <Coins aria-label={iconValue} className="mx-auto h-4 w-4 text-[#667085]" />
  }

  if (iconValue.includes('lucide-rectangle-horizontal')) {
    return <RectangleHorizontal aria-label={iconValue} className="mx-auto h-4 w-4 text-[#667085]" />
  }

  return <i aria-label={iconValue} className={iconValue} title={iconValue} />
}

function sanitizeSvg(value: string) {
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '')
}
