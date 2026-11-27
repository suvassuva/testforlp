'use client'

import Image from 'next/image'
import { Copy, ListOrdered, Printer, X } from 'lucide-react'
import { useMemo, useState } from 'react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import type { AdminOrder, AdminOrderStatus } from '@/lib/orders'
import { formatGramLabel } from '@/lib/productPricing'

type SortKey = 'id' | 'orderNumber' | 'customerName' | 'branchId' | 'createdAt' | 'total'
type SortDirection = 'asc' | 'desc'

const pageSize = 10
const orderStatusOptions: { label: string; value: AdminOrderStatus }[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Rejected', value: 'rejected' },
]
const orderStatusLabels: Record<AdminOrderStatus, string> = {
  delivered: 'Delivered',
  pending: 'Pending',
  rejected: 'Rejected',
}

export function OrdersDatatable({
  currentStatus,
  rows,
}: {
  currentStatus: AdminOrderStatus
  rows: AdminOrder[]
}) {
  const [tableRows, setTableRows] = useState(rows)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')
  const [statusDrafts, setStatusDrafts] = useState<Record<number, AdminOrderStatus>>({})
  const [statusMessage, setStatusMessage] = useState<{
    text: string
    type: 'error'
  } | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase()
    const searched = query
      ? tableRows.filter((row) =>
          [
            row.id,
            row.orderNumber,
            row.status,
            row.customerName,
            row.mobile,
            row.email,
            row.address,
            row.landmark,
            row.paymentMethod,
            row.branchId,
            row.branchSearch,
            row.subtotal,
            row.gst,
            row.total,
            row.items
              .map((item) => [item.productName, item.purity, item.gram, item.qty].join(' '))
              .join(' '),
          ]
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
      [
        'SL No',
        'Order Number',
        'Date',
        'Customer',
        'Mobile',
        'Email',
        'Branch',
        'Products',
        'Subtotal',
        'GST',
        'Total',
        'Status',
      ].join('\t'),
      ...filteredRows.map((row, index) =>
        [
          index + 1,
          row.orderNumber,
          formatDate(row.createdAt),
          row.customerName,
          row.mobile,
          row.email,
          row.branchId,
          getItemsText(row),
          row.subtotal,
          row.gst,
          row.total,
          row.status,
        ].join('\t'),
      ),
    ].join('\n')

    await navigator.clipboard.writeText(text)
  }

  async function updateOrderStatus(row: AdminOrder) {
    const nextStatus = statusDrafts[row.id] ?? normalizeOrderStatus(row.status)

    setUpdatingId(row.id)
    setStatusMessage(null)

    try {
      const response = await fetch(`/api/orders/${row.id}/status`, {
        body: JSON.stringify({ status: nextStatus }),
        headers: { 'Content-Type': 'application/json' },
        method: 'PATCH',
      })
      const data = (await response.json().catch(() => null)) as
        | { message?: string; status?: string }
        | null

      if (!response.ok || !data?.status) {
        throw new Error(data?.message || 'Could not update order status')
      }

      if (data.status === currentStatus) {
        setTableRows((currentRows) =>
          currentRows.map((currentRow) =>
            currentRow.id === row.id ? { ...currentRow, status: data.status || currentStatus } : currentRow,
          ),
        )
      } else {
        setTableRows((currentRows) => currentRows.filter((currentRow) => currentRow.id !== row.id))
      }

      setStatusDrafts((currentDrafts) => {
        const nextDrafts = { ...currentDrafts }
        delete nextDrafts[row.id]
        return nextDrafts
      })
      const updatedStatus = normalizeOrderStatus(data.status)
      showSuccessToast({
        title: 'Order Updated',
        description: `Order ${row.orderNumber} moved to ${orderStatusLabels[updatedStatus]}.`,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not update order status'

      setStatusMessage({
        text: message,
        type: 'error',
      })
      showErrorToast({ title: 'Update Failed', description: message })
    } finally {
      setUpdatingId(null)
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

      {statusMessage ? (
        <p
          className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-[#be123c]"
        >
          {statusMessage.text}
        </p>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1420px] border-collapse border border-[#d9e0e7] text-sm text-black">
          <thead>
            <tr>
              <th className="w-20 border border-[#d9e0e7] bg-white px-2 py-3 text-right font-bold">
                SL No
              </th>
              <SortableHeader label="Order Number" onSort={() => toggleSort('orderNumber')} sortDirection={sortDirection} sorted={sortKey === 'orderNumber'} width="w-44" />
              <SortableHeader label="Date" onSort={() => toggleSort('createdAt')} sortDirection={sortDirection} sorted={sortKey === 'createdAt'} width="w-40" />
              <SortableHeader label="Customer" onSort={() => toggleSort('customerName')} sortDirection={sortDirection} sorted={sortKey === 'customerName'} width="w-56" />
              <th className="w-24 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                KYC
              </th>
              <th className="w-36 border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold">
                Mobile
              </th>
              <th className="w-60 border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold">
                Email
              </th>
              <th className="w-72 border border-[#d9e0e7] bg-white px-2 py-3 text-left font-bold">
                Address
              </th>
              <SortableHeader label="Branch" onSort={() => toggleSort('branchId')} sortDirection={sortDirection} sorted={sortKey === 'branchId'} width="w-32" />
              <th className="w-36 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                Ordered Items
              </th>
              <SortableHeader align="right" label="Total" onSort={() => toggleSort('total')} sortDirection={sortDirection} sorted={sortKey === 'total'} width="w-32" />
              <th className="w-28 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                Status
              </th>
              <th className="w-56 border border-[#d9e0e7] bg-white px-2 py-3 text-center font-bold">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length > 0 ? (
              pageRows.map((row, index) => (
                <tr className="align-top odd:bg-white even:bg-[#fafafa]" key={row.id}>
                  <td className="border border-[#d9e0e7] px-2 py-3 text-right">
                    {(currentPage - 1) * pageSize + index + 1}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3 font-semibold">
                    {row.orderNumber}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3 text-[#536173]">
                    {formatDate(row.createdAt)}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3">
                    <span className="font-semibold">{row.customerName}</span>
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3 text-center">
                    {row.kycDocumentPath ? (
                      <KycThumbnail row={row} />
                    ) : (
                      <span className="text-[#94a3b8]">-</span>
                    )}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3">{row.mobile}</td>
                  <td className="border border-[#d9e0e7] px-2 py-3">{row.email}</td>
                  <td className="max-w-[288px] border border-[#d9e0e7] px-2 py-3">
                    <span className="line-clamp-2" title={row.address}>
                      {row.address}
                    </span>
                    {row.landmark ? (
                      <span className="mt-1 block text-xs text-[#667085]">{row.landmark}</span>
                    ) : null}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3">
                    <span className="font-semibold">{row.branchId}</span>
                    {row.branchSearch ? (
                      <span className="mt-1 block text-xs text-[#667085]">{row.branchSearch}</span>
                    ) : null}
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3 text-center">
                    <button
                      className="inline-flex h-9 items-center justify-center gap-2 rounded bg-[#287f71] px-3 text-xs font-bold text-white transition hover:bg-[#226c60]"
                      onClick={() => setSelectedOrder(row)}
                      type="button"
                    >
                      <ListOrdered className="h-4 w-4" aria-hidden="true" />
                      {row.items.length} Items
                    </button>
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3 text-right font-bold text-[#a80e15]">
                    {formatCurrency(row.total)}
                    <span className="mt-1 block text-xs font-semibold text-[#667085]">
                      GST {formatCurrency(row.gst)}
                    </span>
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3 text-center">
                    <span className="inline-flex rounded-full bg-[#fff7dc] px-3 py-1 text-xs font-bold uppercase text-[#9a3412]">
                      {row.status}
                    </span>
                  </td>
                  <td className="border border-[#d9e0e7] px-2 py-3">
                    <form
                      className="flex items-center justify-center gap-2"
                      onSubmit={(event) => {
                        event.preventDefault()
                        void updateOrderStatus(row)
                      }}
                    >
                      <select
                        className="h-9 rounded border border-[#cfd8e3] bg-white px-2 text-xs font-semibold outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
                        disabled={updatingId === row.id}
                        onChange={(event) =>
                          setStatusDrafts((currentDrafts) => ({
                            ...currentDrafts,
                            [row.id]: event.target.value as AdminOrderStatus,
                          }))
                        }
                        value={statusDrafts[row.id] ?? normalizeOrderStatus(row.status)}
                      >
                        {orderStatusOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <button
                        className="h-9 rounded bg-[#287f71] px-3 text-xs font-bold text-white transition hover:bg-[#226c60] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={updatingId === row.id}
                        type="submit"
                      >
                        {updatingId === row.id ? 'Saving...' : 'Submit'}
                      </button>
                    </form>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="border border-[#d9e0e7] px-3 py-8 text-center text-[#64748b]" colSpan={13}>
                  No {currentStatus} orders found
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

      {selectedOrder ? (
        <OrderItemsModal onClose={() => setSelectedOrder(null)} order={selectedOrder} />
      ) : null}
    </div>
  )
}

function KycThumbnail({ row }: { row: AdminOrder }) {
  return (
    <a
      aria-label={`View KYC document for ${row.orderNumber}`}
      className="relative block h-12 w-12 shrink-0 overflow-hidden rounded border border-[#dde3ea] bg-[#f8fafb]"
      href={row.kycDocumentPath}
      rel="noreferrer"
      target="_blank"
    >
      <Image
        alt={`KYC document for ${row.orderNumber}`}
        className="object-cover"
        fill
        sizes="48px"
        src={row.kycDocumentPath}
        unoptimized
      />
    </a>
  )
}

function OrderItemsModal({
  onClose,
  order,
}: {
  onClose: () => void
  order: AdminOrder
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <section
        className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded bg-white shadow-[0_24px_60px_rgba(15,23,42,0.24)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#dde3ea] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#29364d]">Ordered Items</h2>
            <p className="mt-1 text-sm font-semibold text-[#667085]">{order.orderNumber}</p>
          </div>
          <button
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#667085] hover:bg-[#f2f5f8]"
            onClick={onClose}
            type="button"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-5">
          {order.items.length ? (
            <div className="grid gap-3">
              {order.items.map((item, index) => (
                <article
                  className="grid grid-cols-[64px_1fr_auto] gap-4 rounded border border-[#dde3ea] bg-white p-3"
                  key={`${order.id}-${item.productId}-${index}`}
                >
                  <div className="relative h-16 w-16 overflow-hidden rounded border border-[#dde3ea] bg-[#f8fafb]">
                    {item.image ? (
                      <Image
                        alt={item.productName}
                        className="object-cover"
                        fill
                        sizes="64px"
                        src={item.image}
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-[#29364d]">{item.productName}</p>
                    <p className="mt-1 text-sm font-semibold text-[#667085]">
                      {[item.purity, item.gram ? formatGramLabel(item.gram) : '', `Qty ${item.qty}`]
                        .filter(Boolean)
                        .join(' | ')}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-[#667085]">
                      Unit {formatCurrency(item.unitPrice)} | GST {formatCurrency(item.gst)}
                    </p>
                  </div>
                  <p className="text-right text-sm font-bold text-[#a80e15]">
                    {formatCurrency(item.cost)}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded border border-dashed border-[#dde3ea] px-4 py-10 text-center text-sm font-semibold text-[#64748b]">
              No products found for this order.
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#dde3ea] bg-[#f8fafb] px-5 py-4 text-sm font-bold">
          <span>Total</span>
          <span className="text-lg text-[#a80e15]">{formatCurrency(order.total)}</span>
        </div>
      </section>
    </div>
  )
}

function SortableHeader({
  align = 'left',
  label,
  onSort,
  sortDirection,
  sorted,
  width,
}: {
  align?: 'left' | 'right'
  label: string
  onSort: () => void
  sortDirection: SortDirection
  sorted: boolean
  width?: string
}) {
  return (
    <th
      className={`border border-[#d9e0e7] bg-white px-2 py-3 font-bold ${
        align === 'right' ? 'text-right' : 'text-left'
      } ${width ?? ''}`}
    >
      <button
        className={`flex w-full items-center gap-3 ${
          align === 'right' ? 'justify-end text-right' : 'justify-between text-left'
        }`}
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

function getSortValue(row: AdminOrder, key: SortKey) {
  if (key === 'id') return row.id
  if (key === 'total') return Number(row.total)
  if (key === 'createdAt') return new Date(row.createdAt).getTime()
  return row[key]
}

function getItemsText(row: AdminOrder) {
  return row.items
    .map((item) =>
      [
        item.productName,
        item.purity,
        item.gram ? formatGramLabel(item.gram) : '',
        `Qty ${item.qty}`,
        formatCurrency(item.cost),
      ]
        .filter(Boolean)
        .join(' '),
    )
    .join('; ')
}

function normalizeOrderStatus(value: string): AdminOrderStatus {
  return orderStatusOptions.some((option) => option.value === value)
    ? (value as AdminOrderStatus)
    : 'pending'
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

function formatCurrency(value: string | number) {
  const amount = Number(value)

  if (!Number.isFinite(amount)) return '₹0'

  return new Intl.NumberFormat('en-IN', {
    currency: 'INR',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(amount)
}
