import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getCurrentBuyingGoldRates, upsertBuyingGoldRates } from '@/lib/buyingGoldRates'

export const dynamic = 'force-dynamic'

type RatesPayload = {
  rate22k?: unknown
  rate24k?: unknown
}

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function parseRate(value: unknown) {
  const rate = Number(String(value ?? '').replace(/,/g, '').trim())
  return Number.isFinite(rate) && rate > 0 ? rate : null
}

export async function GET() {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.json(await getCurrentBuyingGoldRates())
}

export async function POST(request: Request) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as RatesPayload
  const rate24k = parseRate(body.rate24k)
  const rate22k = parseRate(body.rate22k)

  if (!rate24k || !rate22k) {
    return NextResponse.json({ message: 'Enter valid 24K and 22K rates' }, { status: 400 })
  }

  return NextResponse.json(await upsertBuyingGoldRates({ rate22k, rate24k }))
}
