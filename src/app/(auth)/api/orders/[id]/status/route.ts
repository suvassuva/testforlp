import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { isAdminOrderStatus, updateAdminOrderStatus } from '@/lib/orders'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const orderId = Number.parseInt(id, 10)

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ message: 'Invalid order id' }, { status: 400 })
  }

  const body = (await request.json().catch(() => null)) as { status?: string } | null
  const status = String(body?.status || '').trim().toLowerCase()

  if (!isAdminOrderStatus(status)) {
    return NextResponse.json({ message: 'Invalid order status' }, { status: 400 })
  }

  const order = await updateAdminOrderStatus({ orderId, status })

  if (!order) {
    return NextResponse.json({ message: 'Order not found' }, { status: 404 })
  }

  return NextResponse.json(order)
}
