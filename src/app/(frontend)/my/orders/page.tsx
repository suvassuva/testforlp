import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'
import { getUserOrders } from '@/lib/orders'
import { formatGramLabel } from '@/lib/productPricing'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'

export const metadata: Metadata = {
  title: 'My Orders | Attica Gold Company',
  description: 'View your Attica Gold Company order history.',
  robots: NOINDEX_FOLLOW_ROBOTS,
}

export default async function MyOrdersPage() {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/login?redirect=/my/orders')
  }

  const orders = await getUserOrders(session.id)

  return (
    <main className="bg-white text-[#30231c]">
      <section className="container max-w-6xl py-10 md:py-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-[var(--font-poppins)] text-3xl font-extrabold tracking-tight text-[#a80e15] md:text-4xl">
              My Orders
            </h1>
            <p className="mt-2 text-sm font-semibold text-neutral-500">
              Orders linked to {session.email}
            </p>
          </div>
          <Link
            className="inline-flex h-11 w-fit items-center justify-center rounded-md bg-[#a80e15] px-4 text-sm font-bold text-white transition hover:bg-[#7f0910]"
            href="/buy-gold"
          >
            Continue Shopping
          </Link>
        </div>

        {orders.length > 0 ? (
          <div className="mt-7 grid gap-4">
            {orders.map((order) => (
              <article
                className="overflow-hidden rounded-lg border border-[#edcf8e] bg-white shadow-sm"
                key={order.id}
              >
                <table className="w-full border-collapse text-left">
                  <tbody>
                    <tr className="border-b border-[#f2dfb0]">
                      <td className="px-4 py-4 align-top">
                        <h2 className="font-[var(--font-poppins)] text-lg font-extrabold">
                          {order.orderNumber}
                        </h2>
                        <p className="mt-1 text-xs font-bold text-neutral-500">
                          {formatDate(order.createdAt)} · Branch: {order.branchId || '-'}
                        </p>
                      </td>
                      <td className="w-40 px-4 py-4 text-right align-top">
                        <span className="inline-flex rounded-full bg-[#fff7dc] px-3 py-1 text-xs font-extrabold uppercase text-[#8b3030]">
                          {order.status}
                        </span>
                        <p className="mt-2 font-[var(--font-poppins)] text-lg font-extrabold text-[#a80e15]">
                          {formatCurrency(order.total)}
                        </p>
                      </td>
                    </tr>

                    {order.items.map((item) => (
                      <tr
                        className="border-b border-white bg-[#fffdf8]"
                        key={`${order.id}-${item.productId}`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {item.image ? (
                              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border border-[#f2dfb0] bg-white">
                                <Image
                                  alt={item.productName}
                                  className="object-cover"
                                  fill
                                  sizes="64px"
                                  src={item.image}
                                />
                              </div>
                            ) : null}
                            <div className="min-w-0">
                              <p className="font-[var(--font-poppins)] text-sm font-extrabold">
                                {item.productName}
                              </p>
                              <p className="mt-1 text-xs font-bold text-neutral-500">
                                {item.purity}
                                {item.gram ? ` | ${formatGramLabel(item.gram)}` : ''} · Qty {item.qty}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right align-top font-[var(--font-poppins)] text-sm font-extrabold text-[#a80e15]">
                          {formatCurrency(item.cost)}
                        </td>
                      </tr>
                    ))}

                    <tr>
                      <td className="px-4 py-4" colSpan={2}>
                        <Link
                          className="inline-flex text-sm font-bold text-[#a80e15] hover:underline"
                          href={`/my/orders/${order.id}/invoice`}
                        >
                          View Invoice Bill
                        </Link>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-lg border border-dashed border-[#edcf8e] bg-[#fffdf8] px-6 py-14 text-center">
            <h2 className="font-[var(--font-poppins)] text-xl font-extrabold">No orders found</h2>
            <p className="mt-2 text-sm font-semibold text-neutral-500">
              Your completed checkout orders will appear here.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}

function formatCurrency(value: string) {
  return new Intl.NumberFormat('en-IN', {
    currency: 'INR',
    maximumFractionDigits: 0,
    style: 'currency',
  }).format(Number(value) || 0)
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}
