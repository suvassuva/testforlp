'use client'

import Image from 'next/image'
import { useEffect, useMemo, useState } from 'react'
import { Pencil, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import { hasAdminPermission, type AdminRole } from '@/lib/adminPermissions'
import { KeywordBadges } from '../components/KeywordBadges'

export type BranchRow = {
  id: number
  branch_id: string
  image: string
  image_version?: number
  branch_name: string
  branch_slug: string
  meta_title: string
  meta_keyword: string
  meta_description: string
  addressline: string
  area: string
  city: string
  latitude: string
  longitude: string
  state: string
  pincode: string
  timings: string
  url: string
  status: number
}

type SortKey = keyof BranchRow
type SortDirection = 'asc' | 'desc'
type BranchForm = Omit<BranchRow, 'id' | 'image' | 'image_version' | 'status'> & { status: string }

const columns: { key: SortKey; label: string; align?: 'right' }[] = [
  { key: 'id', label: 'ID', align: 'right' },
  { key: 'branch_id', label: 'Branch ID' },
  { key: 'image', label: 'Image' },
  { key: 'branch_name', label: 'Branch Name' },
  { key: 'branch_slug', label: 'Branch Slug' },
  { key: 'addressline', label: 'Address' },
  { key: 'area', label: 'Area' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'pincode', label: 'Pincode' },
  { key: 'timings', label: 'Timings' },
  { key: 'status', label: 'Status', align: 'right' },
]

const pageSize = 10

function getBranchDisplayName(row: Pick<BranchRow, 'branch_id' | 'branch_name'>) {
  return row.branch_name || row.branch_id
}

export function BranchesDatatable({
  permissions,
  role,
  rows,
}: {
  permissions?: readonly string[] | null
  role?: AdminRole | null
  rows: BranchRow[]
}) {
  const [tableRows, setTableRows] = useState(rows)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey>('id')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [editingRow, setEditingRow] = useState<BranchRow | null>(null)
  const [editForm, setEditForm] = useState<BranchForm | null>(null)
  const [editImage, setEditImage] = useState<File | null>(null)
  const [editImagePreview, setEditImagePreview] = useState('')
  const [savingId, setSavingId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const canEdit = hasAdminPermission({ permission: 'branches_edit', permissions, role })
  const canDelete = hasAdminPermission({ permission: 'branches_delete', permissions, role })
  const canToggleStatus = hasAdminPermission({ permission: 'branches_status', permissions, role })
  const canUseActions = canEdit || canDelete || canToggleStatus

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const searched = query
      ? tableRows.filter((row) =>
          [
            row.id,
            row.branch_id,
            row.image,
            row.branch_name,
            row.branch_slug,
            row.meta_title,
            row.meta_keyword,
            row.meta_description,
            row.addressline,
            row.area,
            row.city,
            row.state,
            row.pincode,
            row.timings,
            row.status,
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
    if (key === sortKey) {
      setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDirection('asc')
    }
  }

  async function copyRows() {
    const text = [
      columns.map((column) => column.label).join('\t'),
      ...filteredRows.map((row) => columns.map((column) => row[column.key]).join('\t')),
    ].join('\n')

    await navigator.clipboard.writeText(text)
  }

  function printRows() {
    window.print()
  }

  function openEditModal(row: BranchRow) {
    setEditImage(null)
    setEditImagePreview('')
    setEditingRow(row)
    setEditForm({
      addressline: row.addressline,
      area: row.area,
      branch_id: row.branch_id,
      branch_name: row.branch_name,
      branch_slug: row.branch_slug,
      city: row.city,
      latitude: row.latitude,
      longitude: row.longitude,
      meta_description: row.meta_description,
      meta_keyword: row.meta_keyword,
      meta_title: row.meta_title,
      pincode: row.pincode,
      state: row.state,
      status: String(row.status),
      timings: row.timings,
      url: row.url,
    })
  }

  function closeEditModal() {
    if (editImagePreview) URL.revokeObjectURL(editImagePreview)
    setEditImage(null)
    setEditImagePreview('')
    setEditingRow(null)
    setEditForm(null)
  }

  function updateEditForm(key: keyof BranchForm, value: string) {
    setEditForm((currentForm) => (currentForm ? { ...currentForm, [key]: value } : currentForm))
  }

  function updateEditImage(file: File | null) {
    if (editImagePreview) URL.revokeObjectURL(editImagePreview)

    if (file && !file.type.startsWith('image/')) {
      showErrorToast({ title: 'Invalid File', description: 'Only image files can be uploaded.' })
      setEditImage(null)
      setEditImagePreview('')
      return
    }

    setEditImage(file)
    setEditImagePreview(file ? URL.createObjectURL(file) : '')
  }

  async function saveBranch() {
    if (!editingRow || !editForm) return

    setSavingId(editingRow.id)

    try {
      const formData = new FormData()
      Object.entries(editForm).forEach(([key, value]) => formData.set(key, value))
      if (editImage) formData.set('image', editImage)

      const response = await fetch(`/api/branches/${editingRow.id}`, {
        body: formData,
        method: 'PATCH',
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(data?.message || 'Failed to update branch')
      }

      const data = (await response.json()) as BranchRow

      setTableRows((currentRows) =>
        currentRows.map((currentRow) => (currentRow.id === editingRow.id ? data : currentRow)),
      )
      showSuccessToast({
        title: 'Success',
        description: `Branch ${getBranchDisplayName(data)} updated successfully.`,
      })
      closeEditModal()
    } catch (caughtError) {
      showErrorToast({
        title: 'Update Failed',
        description: caughtError instanceof Error ? caughtError.message : 'Failed to update branch',
      })
    } finally {
      setSavingId(null)
    }
  }

  async function deleteBranch(row: BranchRow) {
    const confirmed = window.confirm(`Delete branch ${row.branch_name || row.branch_id}?`)

    if (!confirmed) return

    setDeletingId(row.id)

    try {
      const response = await fetch(`/api/branches/${row.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(data?.message || 'Failed to delete branch')
      }

      setTableRows((currentRows) => currentRows.filter((currentRow) => currentRow.id !== row.id))
      showSuccessToast({
        title: 'Success',
        description: `Branch ${getBranchDisplayName(row)} deleted successfully.`,
      })
    } catch (caughtError) {
      showErrorToast({
        title: 'Delete Failed',
        description: caughtError instanceof Error ? caughtError.message : 'Failed to delete branch',
      })
    } finally {
      setDeletingId(null)
    }
  }

  async function toggleStatus(row: BranchRow) {
    setTogglingId(row.id)

    try {
      const response = await fetch(`/api/branches/${row.id}/status`, {
        body: JSON.stringify({ status: row.status === 1 ? 0 : 1 }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'PATCH',
      })

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(data?.message || 'Failed to update branch status')
      }

      const data = (await response.json()) as { status: number }

      setTableRows((currentRows) =>
        currentRows.map((currentRow) =>
          currentRow.id === row.id ? { ...currentRow, status: data.status } : currentRow,
        ),
      )
      showSuccessToast({
        title: 'Success',
        description: `Branch ${getBranchDisplayName(row)} marked ${data.status === 1 ? 'Active' : 'Inactive'}.`,
      })
    } catch (caughtError) {
      showErrorToast({
        title: 'Status Update Failed',
        description:
          caughtError instanceof Error ? caughtError.message : 'Failed to update branch status',
      })
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <div className="p-5">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2">
          <button
            className="rounded-l bg-[#963b68] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#823158]"
            onClick={() => void copyRows()}
            type="button"
          >
            Copy
          </button>
          <button
            className="rounded-r bg-[#963b68] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#823158]"
            onClick={printRows}
            type="button"
          >
            Print
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm text-[#40516a]">
          Search:
          <input
            className="h-9 w-44 rounded border border-[#cfd8e3] px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
            onChange={(event) => updateSearch(event.target.value)}
            type="search"
            value={search}
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1900px] border-collapse border border-[#d9e0e7] text-sm text-black">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  className={`border border-[#d9e0e7] bg-white px-2 py-3 font-bold ${
                    column.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                  key={column.key}
                >
                  <button
                    className="flex w-full items-center justify-between gap-3 text-left"
                    onClick={() => toggleSort(column.key)}
                    type="button"
                  >
                    <span className={column.align === 'right' ? 'ml-auto' : ''}>
                      {column.label}
                    </span>
                    <span className="flex flex-col text-[10px] leading-3 text-[#cfd3d8]">
                      <span
                        className={
                          sortKey === column.key && sortDirection === 'asc' ? 'text-[#6b7280]' : ''
                        }
                      >
                        ▲
                      </span>
                      <span
                        className={
                          sortKey === column.key && sortDirection === 'desc' ? 'text-[#6b7280]' : ''
                        }
                      >
                        ▼
                      </span>
                    </span>
                  </button>
                </th>
              ))}
              {canUseActions ? (
                <th className="border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                  Action
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {pageRows.length > 0 ? (
              pageRows.map((row) => (
                <tr className="odd:bg-white even:bg-[#fafafa]" key={row.id}>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-right">{row.id}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.branch_id}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">
                    <BranchImage row={row} />
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.branch_name || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.branch_slug || '-'}</td>
                  <td className="max-w-[520px] border border-[#d9e0e7] px-2 py-2">
                    {row.addressline}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.area}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.city}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.state}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.pincode}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.timings || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-right">
                    <span
                      className={`inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold ${
                        row.status === 1
                          ? 'bg-[#e6f1ef] text-[#287f71] ring-1 ring-[#287f71]/20'
                          : 'bg-[#fff1f2] text-[#be123c] ring-1 ring-[#be123c]/20'
                      }`}
                    >
                      {row.status === 1 ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {canUseActions ? (
                    <td className="border border-[#d9e0e7] px-2 py-2">
                      <div className="flex items-center justify-center gap-2">
                        {canToggleStatus ? (
                          <button
                            aria-label={row.status === 1 ? 'Set inactive' : 'Set active'}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded border transition ${
                              row.status === 1
                                ? 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c] hover:bg-[#ffe4e6]'
                                : 'border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d] hover:bg-[#dcfce7]'
                            } ${togglingId === row.id ? 'opacity-60' : ''}`}
                            disabled={togglingId === row.id}
                            onClick={() => void toggleStatus(row)}
                            title={row.status === 1 ? 'Set inactive' : 'Set active'}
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
                            aria-label={`Edit ${row.branch_name || row.branch_id}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8] transition hover:bg-[#dbeafe]"
                            onClick={() => openEditModal(row)}
                            title="Edit"
                            type="button"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            aria-label={`Delete ${row.branch_name || row.branch_id}`}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded border border-[#fecdd3] bg-[#fff1f2] text-[#be123c] transition hover:bg-[#ffe4e6] ${
                              deletingId === row.id ? 'opacity-60' : ''
                            }`}
                            disabled={deletingId === row.id}
                            onClick={() => void deleteBranch(row)}
                            title="Delete"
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
                  colSpan={canUseActions ? columns.length + 1 : columns.length}
                >
                  No matching branches found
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
          {Array.from({ length: totalPages }, (_, index) => index + 1)
            .filter(
              (pageNumber) =>
                totalPages <= 7 ||
                pageNumber === 1 ||
                pageNumber === totalPages ||
                Math.abs(pageNumber - currentPage) <= 2,
            )
            .map((pageNumber, index, visiblePages) => {
              const previous = visiblePages[index - 1]
              const needsGap = previous && pageNumber - previous > 1

              return (
                <span className="flex" key={pageNumber}>
                  {needsGap ? (
                    <span className="flex h-9 items-center border-y border-[#d9e0e7] px-3 text-[#6b778a]">
                      ...
                    </span>
                  ) : null}
                  <button
                    className={`h-9 border border-l-0 border-[#d9e0e7] px-3 ${
                      pageNumber === currentPage
                        ? 'bg-[#287f71] text-white'
                        : 'bg-white text-[#40516a]'
                    }`}
                    onClick={() => setPage(pageNumber)}
                    type="button"
                  >
                    {pageNumber}
                  </button>
                </span>
              )
            })}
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

      {editingRow && editForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#dde3ea] bg-white px-5 py-4">
              <h2 className="text-base font-bold text-[#40516a]">Edit Branch</h2>
              <button
                aria-label="Close edit modal"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#d9e0e7] text-[#40516a]"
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
                void saveBranch()
              }}
            >
              <FormInput
                label="Branch ID"
                onChange={(value) => updateEditForm('branch_id', value)}
                value={editForm.branch_id}
              />
              <div className="flex flex-col gap-2 text-sm font-semibold text-[#40516a]">
                <span>Branch Image</span>
                <div className="flex items-center gap-3">
                  {editImagePreview ? (
                    <Image
                      alt="New branch image preview"
                      className="h-20 w-28 rounded border border-[#d9e0e7] object-cover"
                      height={80}
                      src={editImagePreview}
                      unoptimized
                      width={112}
                    />
                  ) : (
                    <BranchImage large row={editingRow} />
                  )}
                  <input
                    accept="image/*"
                    className="block w-full text-sm font-normal file:mr-3 file:rounded file:border-0 file:bg-[#287f71] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
                    onChange={(event) => updateEditImage(event.target.files?.[0] || null)}
                    type="file"
                  />
                </div>
                <span className="text-xs font-normal text-[#667085]">
                  Images only, up to 10 MB. Saved as{' '}
                  {editForm.branch_id.trim().toLowerCase() || 'branch-id'}.webp.
                </span>
              </div>
              <FormInput
                label="Branch Name"
                onChange={(value) => updateEditForm('branch_name', value)}
                value={editForm.branch_name}
              />
              <FormInput
                label="Branch Slug"
                onChange={(value) => updateEditForm('branch_slug', value)}
                value={editForm.branch_slug}
              />
              <FormInput
                label="Area"
                onChange={(value) => updateEditForm('area', value)}
                value={editForm.area}
              />
              <FormInput
                label="City"
                onChange={(value) => updateEditForm('city', value)}
                value={editForm.city}
              />
              <FormInput
                label="State"
                onChange={(value) => updateEditForm('state', value)}
                value={editForm.state}
              />
              <FormInput
                label="Pincode"
                onChange={(value) => updateEditForm('pincode', value)}
                value={editForm.pincode}
              />
              <FormInput
                label="Timings"
                onChange={(value) => updateEditForm('timings', value)}
                value={editForm.timings}
              />
              <FormInput
                label="Latitude"
                max="90"
                min="-90"
                onChange={(value) => updateEditForm('latitude', value)}
                step="any"
                type="number"
                value={editForm.latitude}
              />
              <FormInput
                label="Longitude"
                max="180"
                min="-180"
                onChange={(value) => updateEditForm('longitude', value)}
                step="any"
                type="number"
                value={editForm.longitude}
              />
              <FormInput
                label="URL"
                onChange={(value) => updateEditForm('url', value)}
                value={editForm.url}
              />

              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                Status
                <select
                  className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                  onChange={(event) => updateEditForm('status', event.target.value)}
                  value={editForm.status}
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </label>

              <FormTextarea
                label="Address"
                onChange={(value) => updateEditForm('addressline', value)}
                value={editForm.addressline}
              />
              <FormTextarea
                label="Meta Title"
                onChange={(value) => updateEditForm('meta_title', value)}
                value={editForm.meta_title}
              />
              <KeywordBadgeField
                label="Meta Keyword"
                onChange={(value) => updateEditForm('meta_keyword', value)}
                value={editForm.meta_keyword}
              />
              <FormTextarea
                label="Meta Description"
                onChange={(value) => updateEditForm('meta_description', value)}
                value={editForm.meta_description}
              />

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
                  {savingId === editingRow.id ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function BranchImage({ large = false, row }: { large?: boolean; row: BranchRow }) {
  const [failed, setFailed] = useState(false)
  const filename = row.image || `${row.branch_id.trim().toLowerCase()}.webp`
  const branchImageKey = filename.toLowerCase().endsWith('.webp')
    ? filename.slice(0, -'.webp'.length)
    : filename
  const version = row.image_version ? `?v=${row.image_version}` : ''
  const src = `/api/branch-images/${encodeURIComponent(branchImageKey)}${version}`

  useEffect(() => setFailed(false), [src])

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded bg-[#f1f5f9] text-xs text-[#64748b] ${
          large ? 'h-20 w-28' : 'h-12 w-16'
        }`}
      >
        No image
      </div>
    )
  }

  return (
    <Image
      alt={`${getBranchDisplayName(row)} branch`}
      className={`rounded border border-[#d9e0e7] object-cover ${large ? 'h-20 w-28' : 'h-12 w-16'}`}
      height={large ? 80 : 48}
      onError={() => setFailed(true)}
      src={src}
      unoptimized
      width={large ? 112 : 64}
    />
  )
}

function FormInput({
  label,
  max,
  min,
  onChange,
  step,
  type = 'text',
  value,
}: {
  label: string
  max?: string
  min?: string
  onChange: (value: string) => void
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

function KeywordBadgeField({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: string) => void
  value: string
}) {
  return (
    <div className="flex flex-col gap-1 text-sm font-semibold text-[#40516a] md:col-span-2">
      <span>{label}</span>
      <textarea
        className="min-h-20 rounded border border-[#cfd8e3] px-3 py-2 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
      <div className="rounded border border-[#cfd8e3] bg-white px-3 py-2">
        <KeywordBadges value={value} />
      </div>
    </div>
  )
}
