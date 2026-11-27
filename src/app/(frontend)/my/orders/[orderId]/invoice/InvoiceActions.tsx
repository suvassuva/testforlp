'use client'

import Link from 'next/link'

export function InvoiceActions() {
  return (
    <div className="mt-8 flex gap-3 print:hidden">
      <button
        className="rounded-md bg-[#a80e15] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#7f0910]"
        onClick={() => window.print()}
        type="button"
      >
        Download Invoice
      </button>
      <Link
        className="rounded-md border border-[#edcf8e] px-4 py-2 text-sm font-bold"
        href="/my/orders"
      >
        Back to Orders
      </Link>
    </div>
  )
}
