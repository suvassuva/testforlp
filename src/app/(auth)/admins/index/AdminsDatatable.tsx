'use client'

import { useMemo, useState } from 'react'
import { Copy, Pencil, Printer, Trash2, X } from 'lucide-react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import { adminPermissionItems, type AdminPermission, type AdminRole } from '@/lib/adminPermissions'
import type { AdminRow } from '@/lib/admins'
import { ADMIN_PASSWORD_MIN_LENGTH } from '@/lib/adminPasswordPolicy'

type SortKey = keyof AdminRow
type AdminColumnKey = Exclude<SortKey, 'id'>
type SortDirection = 'asc' | 'desc'
type AdminForm = {
  email: string
  name: string
  password: string
  permissions: AdminPermission[]
  role: AdminRole
}

const columns: { key: AdminColumnKey; label: string; minWidth?: string }[] = [
  { key: 'name', label: 'Name', minWidth: '160px' },
  { key: 'email', label: 'Email', minWidth: '220px' },
  { key: 'role', label: 'Role', minWidth: '150px' },
  { key: 'phone', label: 'Phone', minWidth: '150px' },
  { key: 'address', label: 'Address', minWidth: '320px' },
  { key: 'image', label: 'Image', minWidth: '280px' },
]

const pageSize = 10

export function AdminsDatatable({ rows }: { rows: AdminRow[] }) {
  const [tableRows, setTableRows] = useState(rows)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [sortKey, setSortKey] = useState<SortKey>('id')
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [editingRow, setEditingRow] = useState<AdminRow | null>(null)
  const [editForm, setEditForm] = useState<AdminForm | null>(null)
  const [savingId, setSavingId] = useState<number | null>(null)

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const searched = query
      ? tableRows.filter((row) =>
          [row.id, ...columns.map((column) => row[column.key])]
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
      ['SL No', ...columns.map((column) => column.label)].join('\t'),
      ...filteredRows.map((row, index) =>
        [index + 1, ...columns.map((column) => row[column.key])].join('\t'),
      ),
    ].join('\n')

    await navigator.clipboard.writeText(text)
  }

  function openEditModal(row: AdminRow) {
    setEditingRow(row)
    setEditForm({
      email: row.email,
      name: row.name,
      password: '',
      permissions: row.permissions,
      role: row.role,
    })
  }

  function closeEditModal() {
    setEditingRow(null)
    setEditForm(null)
  }

  function updateEditForm(key: keyof AdminForm, value: string) {
    setEditForm((currentForm) => (currentForm ? { ...currentForm, [key]: value } : currentForm))
  }

  function updateRole(role: AdminRole) {
    setEditForm((currentForm) => (currentForm ? { ...currentForm, role } : currentForm))
  }

  function togglePermission(permission: AdminPermission) {
    setEditForm((currentForm) => {
      if (!currentForm) return currentForm
      const permissions = currentForm.permissions.includes(permission)
        ? currentForm.permissions.filter((currentPermission) => currentPermission !== permission)
        : [...currentForm.permissions, permission]

      return { ...currentForm, permissions }
    })
  }

  async function saveAdmin() {
    if (!editingRow || !editForm) return

    setSavingId(editingRow.id)

    try {
      const response = await fetch(`/api/admins/${editingRow.id}`, {
        body: JSON.stringify(editForm),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'PATCH',
      })
      const data = (await response.json().catch(() => null)) as
        | (AdminRow & { message?: string })
        | null

      if (!response.ok || !data) {
        throw new Error(data?.message || 'Failed to update admin')
      }

      setTableRows((currentRows) =>
        currentRows.map((currentRow) => (currentRow.id === editingRow.id ? data : currentRow)),
      )
      showSuccessToast({
        title: 'Success',
        description: `Admin ${data.name || data.email} updated successfully.`,
      })
      closeEditModal()
    } catch (caughtError) {
      showErrorToast({
        title: 'Update Failed',
        description: caughtError instanceof Error ? caughtError.message : 'Failed to update admin',
      })
    } finally {
      setSavingId(null)
    }
  }

  async function deleteAdmin(row: AdminRow) {
    const confirmed = window.confirm(`Delete admin ${row.name || row.email}?`)

    if (!confirmed) return

    setDeletingId(row.id)

    try {
      const response = await fetch(`/api/admins/${row.id}`, {
        method: 'DELETE',
      })
      const data = (await response.json().catch(() => null)) as { message?: string } | null

      if (!response.ok) {
        throw new Error(data?.message || 'Failed to delete admin')
      }

      setTableRows((currentRows) => currentRows.filter((currentRow) => currentRow.id !== row.id))
      showSuccessToast({
        title: 'Success',
        description: `Admin ${row.name || row.email} deleted successfully.`,
      })
    } catch (caughtError) {
      showErrorToast({
        title: 'Delete Failed',
        description: caughtError instanceof Error ? caughtError.message : 'Failed to delete admin',
      })
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="p-5">
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2">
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
        <table className="w-full min-w-[1150px] border-collapse border border-[#d9e0e7] text-sm text-black">
          <thead>
            <tr>
              <th className="border border-[#d9e0e7] bg-white px-2 py-3 text-right font-bold">
                SL No
              </th>
              {columns.map((column) => (
                <th
                  className="border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold"
                  key={column.key}
                  style={{ minWidth: column.minWidth }}
                >
                  <button
                    className="flex w-full items-center justify-between gap-3 text-left"
                    onClick={() => toggleSort(column.key)}
                    type="button"
                  >
                    <span>{column.label}</span>
                    <span className="flex flex-col text-[10px] leading-3 text-[#cfd3d8]">
                      <span
                        className={
                          sortKey === column.key && sortDirection === 'asc'
                            ? 'text-[#6b7280]'
                            : ''
                        }
                      >
                        ^
                      </span>
                      <span
                        className={
                          sortKey === column.key && sortDirection === 'desc'
                            ? 'text-[#6b7280]'
                            : ''
                        }
                      >
                        v
                      </span>
                    </span>
                  </button>
                </th>
              ))}
              <th className="w-28 border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length > 0 ? (
              pageRows.map((row, index) => (
                <tr className="odd:bg-white even:bg-[#fafafa]" key={row.id}>
                  <td className="border border-[#d9e0e7] px-2 py-2 text-right">
                    {(currentPage - 1) * pageSize + index + 1}
                  </td>
                  {columns.map((column) => (
                    <td
                      className={`border border-[#d9e0e7] px-2 py-2 ${
                        column.key === 'address' || column.key === 'image'
                          ? 'max-w-[360px] truncate'
                          : ''
                      }`}
                      key={column.key}
                      title={String(row[column.key] || '')}
                    >
                      {column.key === 'image' ? (
                        <AdminImagePreview image={row.image} />
                      ) : (
                        row[column.key] || '-'
                      )}
                    </td>
                  ))}
                  <td className="border border-[#d9e0e7] px-2 py-2">
                    <div className="flex gap-2">
                      <button
                        className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#287f71] text-white transition hover:bg-[#226c60]"
                        onClick={() => openEditModal(row)}
                        title="Edit admin"
                        type="button"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        className="inline-flex h-8 w-8 items-center justify-center rounded bg-[#c1121f] text-white transition hover:bg-[#9f0e19] disabled:opacity-60"
                        disabled={deletingId === row.id}
                        onClick={() => void deleteAdmin(row)}
                        title="Delete admin"
                        type="button"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  className="border border-[#d9e0e7] px-3 py-8 text-center text-[#64748b]"
                  colSpan={columns.length + 2}
                >
                  No admins found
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

      {editingRow && editForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-6">
          <div className="w-full max-w-xl rounded bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#dde3ea] px-5 py-4">
              <h2 className="text-base font-bold text-[#40516a]">Edit Admin</h2>
              <button
                className="inline-flex h-8 w-8 items-center justify-center rounded text-[#667085] transition hover:bg-[#f2f5f8]"
                onClick={closeEditModal}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              className="grid gap-4 p-5"
              onSubmit={(event) => {
                event.preventDefault()
                void saveAdmin()
              }}
            >
              <AdminTextField
                label="Name"
                onChange={(value) => updateEditForm('name', value)}
                placeholder="Admin name"
                required
                value={editForm.name}
              />
              <AdminTextField
                label="Email"
                onChange={(value) => updateEditForm('email', value)}
                placeholder="admin@example.com"
                required
                type="email"
                value={editForm.email}
              />
              <AdminTextField
                label="Password"
                minLength={ADMIN_PASSWORD_MIN_LENGTH}
                onChange={(value) => updateEditForm('password', value)}
                placeholder="Leave blank to keep current password"
                type="password"
                value={editForm.password}
              />

              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                Role
                <select
                  className="h-10 rounded border border-[#cfd8e3] px-3 text-sm font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                  disabled={editingRow.id === 1}
                  onChange={(event) => updateRole(event.target.value as AdminRole)}
                  value={editForm.role}
                >
                  <option value="custom">Custom Permissions</option>
                  <option value="super_admin">Super Admin - All Pages</option>
                </select>
              </label>

              {editForm.role === 'custom' ? (
                <fieldset className="grid gap-3 rounded border border-[#dde3ea] p-4">
                  <legend className="px-1 text-sm font-bold text-[#40516a]">Permissions</legend>
                  <div className="grid max-h-72 gap-2 overflow-y-auto pr-1 md:grid-cols-2">
                    {adminPermissionItems.map((permission) => (
                      <label
                        className="flex items-center gap-2 text-sm font-medium text-[#40516a]"
                        key={permission.key}
                      >
                        <input
                          checked={editForm.permissions.includes(permission.key)}
                          className="h-4 w-4 rounded border-[#cfd8e3] text-[#287f71] focus:ring-[#287f71]/30"
                          onChange={() => togglePermission(permission.key)}
                          type="checkbox"
                        />
                        {permission.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ) : (
                <p className="rounded border border-[#d8ebe8] bg-[#f0f7f5] px-3 py-2 text-sm font-semibold text-[#287f71]">
                  This admin can access every sidebar menu, submenu, page, and protected admin API.
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#dde3ea] pt-4">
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

function AdminTextField({
  label,
  minLength,
  onChange,
  placeholder,
  required,
  type = 'text',
  value,
}: {
  label: string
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

function AdminImagePreview({ image }: { image: string }) {
  if (!image) {
    return '-'
  }

  return (
    <div className="flex items-center">
      {/* eslint-disable-next-line @next/next/no-img-element -- Admin table supports local public paths and remote URLs from the admins table. */}
      <img
        alt="Admin"
        className="h-11 w-11 shrink-0 rounded border border-[#d9e0e7] object-cover"
        src={image}
      />
    </div>
  )
}
