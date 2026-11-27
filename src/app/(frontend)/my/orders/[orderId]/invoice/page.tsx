import type { Metadata } from 'next'
import Image from 'next/image'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

import { parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'
import { getUserOrderInvoice } from '@/lib/orders'
import { formatGramLabel } from '@/lib/productPricing'
import { InvoiceActions } from './InvoiceActions'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'

type Args = {
  params: Promise<{ orderId: string }>
}

export const metadata: Metadata = {
  title: 'Invoice | Attica Gold Company',
  description: 'View your Attica Gold Company invoice.',
  robots: NOINDEX_FOLLOW_ROBOTS,
}

export default async function InvoicePage({ params }: Args) {
  const { orderId } = await params
  const parsedOrderId = Number(orderId)
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    redirect(`/login?redirect=/my/orders/${encodeURIComponent(orderId)}/invoice`)
  }

  if (!Number.isInteger(parsedOrderId) || parsedOrderId <= 0) {
    notFound()
  }

  const order = await getUserOrderInvoice({ orderId: parsedOrderId, userId: session.id })

  if (!order) {
    notFound()
  }

  return (
    <main className="invoice-print-page bg-[#4f5757] py-10 text-[#202020] print:bg-white print:py-0">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            body > header,
            body > footer {
              display: none !important;
            }

            @media print {
              header,
              footer {
                display: none !important;
              }

              html,
              body {
                background: #ffffff !important;
                height: auto !important;
              }

              .invoice-print-page {
                padding: 0 !important;
              }

              .invoice-print-sheet {
                box-shadow: none !important;
                max-width: none !important;
                padding: 0 !important;
                width: 100% !important;
              }

              .invoice-print-block {
                padding: 12px 18px !important;
              }

              .invoice-print-title {
                font-size: 22px !important;
                line-height: 1.2 !important;
              }

              .invoice-print-text {
                font-size: 11px !important;
                line-height: 1.5 !important;
              }

              .invoice-print-heading {
                font-size: 16px !important;
                margin-top: 18px !important;
              }

              .invoice-print-table {
                font-size: 11px !important;
                margin-top: 10px !important;
              }

              .invoice-print-table th,
              .invoice-print-table td {
                padding: 6px 8px !important;
              }

              .invoice-print-total {
                font-size: 18px !important;
              }

              .invoice-print-signature {
                margin-top: 20px !important;
              }

              .invoice-print-sheet,
              .invoice-print-block,
              .invoice-print-table,
              .invoice-print-table tr {
                break-inside: avoid;
                page-break-inside: avoid;
              }

              @page {
                margin: 8mm;
                size: A4;
              }
            }
          `,
        }}
      />
      <section className="invoice-print-sheet mx-auto max-w-4xl bg-white px-10 py-12 shadow-2xl print:max-w-none print:shadow-none">
        <div className="invoice-print-block flex justify-between gap-8 bg-[#fff7f0] px-7 py-8">
          <h1 className="invoice-print-title text-3xl font-bold text-[#a80e15]">
            Attica Gold Company
          </h1>
          <div className="invoice-print-text text-right text-sm leading-7">
            <p className="font-bold">Attica Gold Company</p>
            <p>Email: enquiry@atticagoldcompany.com</p>
            <p>Mob: +91 8880 300 300</p>
            <p>11/4, Ground Floor, Next to Sanjevani Press, Suvarna Bhavan,</p>
            <p>Queens Road, Bengaluru, Karnataka 560052</p>
          </div>
        </div>

        <div className="invoice-print-block invoice-print-text mt-3 grid gap-6 bg-[#fff7f0] px-7 py-6 text-sm leading-6 sm:grid-cols-2">
          <div>
            <p>
              <strong>Name: {order.customerName}</strong>
            </p>
            <p>
              <strong>Email: {order.email}</strong>
            </p>
            <p>
              <strong>Phone: {order.mobile}</strong>
            </p>
          </div>
          <div>
            <h2 className="text-lg font-bold">
              <span className="text-[#a80e15]">Invoice:</span> {order.orderNumber}
            </h2>
            <p>Order Date: {formatInvoiceDate(order.updatedAt)}</p>
            <p>Order Status: {order.status}</p>
            <p>Payment Type: {formatPaymentMethod(order.paymentMethod)}</p>
          </div>
        </div>

        <h2 className="invoice-print-heading mt-8 text-xl font-bold">Orders</h2>
        <table className="invoice-print-table mt-5 w-full border-collapse text-sm">
          <thead className="bg-[#a80e15] text-white">
            <tr>
              <th className="px-3 py-2 text-center">Order Name</th>
              <th className="px-3 py-2 text-center">Product Image</th>
              <th className="px-3 py-2 text-center">Price</th>
              <th className="px-3 py-2 text-center">Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr className="border-b border-neutral-100" key={item.productId}>
                <td className="px-3 py-2 text-center">
                  {item.productName}
                  <span className="block text-xs text-neutral-500">
                    {item.purity}
                    {item.gram ? ` | ${formatGramLabel(item.gram)}` : ''} | Qty {item.qty}
                  </span>
                </td>
                <td className="px-3 py-2 text-center">
                  {item.image ? (
                    <span className="relative mx-auto block h-16 w-16 overflow-hidden rounded-md border border-neutral-100 bg-white print:h-12 print:w-12">
                      <Image
                        alt={item.productName}
                        className="object-cover"
                        fill
                        sizes="64px"
                        src={item.image}
                      />
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-2 text-center">{formatCurrency(item.cost)} Rs.</td>
                <td className="px-3 py-2 text-center">{formatCurrency(item.cost)} Rs.</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table className="invoice-print-table mt-5 w-full text-sm">
          <tbody>
            <tr>
              <td className="py-1 text-right font-bold">
                Subtotal: {formatCurrency(order.subtotal)} Rs.
              </td>
            </tr>
            <tr>
              <td className="py-1 text-right font-bold">GST: {formatCurrency(order.gst)} Rs.</td>
            </tr>
            <tr>
              <td className="invoice-print-total py-2 text-right text-2xl font-bold text-[#a80e15]">
                Total: {formatCurrency(order.total)} Rs.
              </td>
            </tr>
          </tbody>
        </table>

        <div className="invoice-print-signature mt-10 flex flex-col justify-end gap-8 sm:flex-row sm:items-end">
          <div className="text-right">
            <p>-----------------------------------</p>
            <h3 className="mt-1 text-sm font-bold text-[#a80e15]">
              Authority Signature: Attica Gold Company
            </h3>
          </div>
        </div>

        <InvoiceActions />
      </section>
    </main>
  )
}

function formatCurrency(value: string) {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function formatInvoiceDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}

function formatPaymentMethod(value: string) {
  return value
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}
