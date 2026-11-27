'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import type { EnquiryColumn, EnquiryRow } from '@/lib/enquiryForms'

type SortKey = keyof EnquiryRow
type SortDirection = 'asc' | 'desc'

const pageSize = 10

export function EnquiryResultsTable({
  columns,
  formName,
  rows,
}: {
  columns: EnquiryColumn[]
  formName: string
  rows: EnquiryRow[]
}) {
  const router = useRouter()
  const [tableRows, setTableRows] = useState(rows)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey>('time')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [deletingIds, setDeletingIds] = useState<number[]>([])
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    setTableRows(rows)
  }, [rows])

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
      const firstValue = getSortValue(first, sortKey)
      const secondValue = getSortValue(second, sortKey)

      if (typeof firstValue === 'number' && typeof secondValue === 'number') {
        return sortDirection === 'asc' ? firstValue - secondValue : secondValue - firstValue
      }

      return sortDirection === 'asc'
        ? String(firstValue).localeCompare(String(secondValue))
        : String(secondValue).localeCompare(String(firstValue))
    })
  }, [columns, tableRows, search, sortDirection, sortKey])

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
        [index + 1, ...columns.map((column) => row[column.key] || '-')].join('\t'),
      ),
    ].join('\n')

    await navigator.clipboard.writeText(text)
  }

  async function deleteRow(row: EnquiryRow) {
    const confirmed = window.confirm(`Delete enquiry #${row.id}?`)

    if (!confirmed) {
      return
    }

    setDeleteError('')
    setDeletingIds((ids) => [...ids, row.id])

    try {
      const response = await fetch(`/api/enquiry/${row.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { message?: string } | null
        throw new Error(body?.message || 'Unable to delete enquiry')
      }

      setTableRows((currentRows) => currentRows.filter((currentRow) => currentRow.id !== row.id))
      router.refresh()
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Unable to delete enquiry')
    } finally {
      setDeletingIds((ids) => ids.filter((id) => id !== row.id))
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
            onClick={() => window.print()}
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

      {deleteError ? (
        <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          {deleteError}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1600px] border-collapse border border-[#d9e0e7] text-sm text-black">
          <thead>
            <tr>
              <th className="border border-[#d9e0e7] bg-white px-2 py-3 text-right font-bold">
                SL No
              </th>
              {columns.map((column) => (
                <th
                  className="border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold"
                  key={column.key}
                >
                  <button
                    className="flex w-full items-center justify-between gap-3 text-left"
                    onClick={() => toggleSort(column.key)}
                    type="button"
                  >
                    <span>{column.label}</span>
                    <span className="flex flex-col text-[10px] leading-3 text-[#cfd3d8]">
                      <span className={sortKey === column.key && sortDirection === 'asc' ? 'text-[#6b7280]' : ''}>
                        ▲
                      </span>
                      <span className={sortKey === column.key && sortDirection === 'desc' ? 'text-[#6b7280]' : ''}>
                        ▼
                      </span>
                    </span>
                  </button>
                </th>
              ))}
              <th className="border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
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
                    <td className="border border-[#d9e0e7] px-2 py-2" key={column.key}>
                      {row[column.key] || '-'}
                    </td>
                  ))}
                  <td className="border border-[#d9e0e7] px-2 py-2 text-center">
                    <button
                      className="rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
                      disabled={deletingIds.includes(row.id)}
                      onClick={() => void deleteRow(row)}
                      type="button"
                    >
                      {deletingIds.includes(row.id) ? 'Deleting...' : 'Delete'}
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="border border-[#d9e0e7] px-3 py-8 text-center text-[#64748b]" colSpan={columns.length + 2}>
                  No {formName} data found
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

function getSortValue(row: EnquiryRow, key: SortKey) {
  if (key === 'time') {
    return getDateTimeSortValue(row)
  }

  if (key === 'date') {
    return Date.parse(`${row.date}T00:00:00`) || 0
  }

  if (key === 'created_at') {
    return Date.parse(row.created_at.replace(' ', 'T')) || 0
  }

  return row[key]
}

function getDateTimeSortValue(row: EnquiryRow) {
  const match = row.time.match(/^(\d{1,2}):(\d{2}):(\d{2})\s*(AM|PM)$/i)

  if (!match) {
    return Date.parse(`${row.date}T${row.time}`) || 0
  }

  const [, rawHour, minute, second, period] = match
  const hour = Number.parseInt(rawHour, 10) % 12
  const hour24 = period.toUpperCase() === 'PM' ? hour + 12 : hour

  return Date.parse(`${row.date}T${String(hour24).padStart(2, '0')}:${minute}:${second}`) || 0
}
