'use client'

import { useMemo, useState } from 'react'

export type BranchContactRow = {
  id: number
  branch_id: string
  branch_name: string
  city: string
  area: string
  state: string
  name: string
  contact: string
  weight: string
  gold_type: string
  language: string
  gclid: string
  utm_source: string
  utm_campaign: string
  keyword: string
  adgroupid: string
  date: string
  time: string
}

type SortKey = keyof BranchContactRow
type SortDirection = 'asc' | 'desc'

const columns: { key: SortKey; label: string; align?: 'right' }[] = [
  { key: 'date', label: 'Date' },
  { key: 'time', label: 'Time' },
  { key: 'branch_id', label: 'Branch ID' },
  { key: 'branch_name', label: 'Branch Name' },
  { key: 'city', label: 'City' },
  { key: 'area', label: 'Area' },
  { key: 'state', label: 'State' },
  { key: 'name', label: 'Name' },
  { key: 'contact', label: 'Contact' },
  { key: 'weight', label: 'Weight' },
  { key: 'gold_type', label: 'Gold Type' },
  { key: 'gclid', label: 'GCLID' },
  { key: 'utm_source', label: 'UTM Source' },
  { key: 'utm_campaign', label: 'UTM Campaign' },
  { key: 'keyword', label: 'Keyword' },
  { key: 'adgroupid', label: 'Adgroup ID' },
]

const pageSize = 10

export function BranchContactsDatatable({ rows }: { rows: BranchContactRow[] }) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sortKey, setSortKey] = useState<SortKey>('time')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const searched = query
      ? rows.filter((row) =>
          columns
            .map((column) => row[column.key])
            .join(' ')
            .toLowerCase()
            .includes(query),
        )
      : rows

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

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1800px] border-collapse border border-[#d9e0e7] text-sm text-black">
          <thead>
            <tr>
              <th className="border border-[#d9e0e7] bg-white px-2 py-3 text-right font-bold">
                SL No
              </th>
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
                    <span className={column.align === 'right' ? 'ml-auto' : ''}>{column.label}</span>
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
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.date}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.time}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.branch_id}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.branch_name || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.city || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.area || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.state || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.name}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.contact}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.weight}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.gold_type}</td>
                  <td className="max-w-[360px] break-words border border-[#d9e0e7] px-2 py-2">{row.gclid || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.utm_source || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.utm_campaign || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.keyword || '-'}</td>
                  <td className="border border-[#d9e0e7] px-2 py-2">{row.adgroupid || '-'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="border border-[#d9e0e7] px-3 py-8 text-center text-[#64748b]" colSpan={columns.length + 1}>
                  No form data found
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

function getSortValue(row: BranchContactRow, key: SortKey) {
  if (key === 'time') {
    return Date.parse(`${row.date}T${row.time}`) || 0
  }

  if (key === 'date') {
    return Date.parse(`${row.date}T00:00:00`) || 0
  }

  return row[key]
}
