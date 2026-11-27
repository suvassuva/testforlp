'use client'

import { useMemo, useState } from 'react'
import { Copy, Printer } from 'lucide-react'

export type UserRow = {
  id: number
  name: string
  email: string
  phone: string
  image: string
  address: string
  created_at: string
  updated_at: string
}

type SortKey = keyof UserRow
type SortDirection = 'asc' | 'desc'
type UserColumnKey = Exclude<SortKey, 'id'>

const columns: { key: UserColumnKey; label: string; minWidth?: string }[] = [
  { key: 'name', label: 'Name', minWidth: '160px' },
  { key: 'email', label: 'Email', minWidth: '220px' },
  { key: 'phone', label: 'Phone', minWidth: '150px' },
  { key: 'image', label: 'Image URL', minWidth: '240px' },
  { key: 'address', label: 'Address', minWidth: '280px' },
  { key: 'created_at', label: 'Created At', minWidth: '170px' },
  { key: 'updated_at', label: 'Updated At', minWidth: '170px' },
]

const pageSize = 10

export function UsersDatatable({ rows }: { rows: UserRow[] }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey>('id')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const searched = query
      ? rows.filter((row) =>
          [row.id, ...columns.map((column) => row[column.key])]
            .join(' ')
            .toLowerCase()
            .includes(query),
        )
      : rows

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
  }, [rows, search, sortDirection, sortKey])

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
        <table className="min-w-[1470px] w-full border-collapse border border-[#d9e0e7] text-sm text-black">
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
                      <span className={sortKey === column.key && sortDirection === 'asc' ? 'text-[#6b7280]' : ''}>▲</span>
                      <span className={sortKey === column.key && sortDirection === 'desc' ? 'text-[#6b7280]' : ''}>▼</span>
                    </span>
                  </button>
                </th>
              ))}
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
                        column.key === 'address' || column.key === 'image' ? 'max-w-[320px] truncate' : ''
                      }`}
                      key={column.key}
                      title={String(row[column.key] || '')}
                    >
                      {row[column.key] || '-'}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td className="border border-[#d9e0e7] px-3 py-8 text-center text-[#64748b]" colSpan={columns.length + 1}>
                  No users found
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
    </div>
  )
}
