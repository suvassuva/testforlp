import { NextResponse } from 'next/server'

import { getCurrentBuyingGoldRates } from '@/lib/buyingGoldRates'

export const dynamic = 'force-dynamic'

// Public endpoint for the blog's live gold-rate widget. Rates are already
// public information (shown on the homepage), so no auth is required.
export async function GET() {
  try {
    const rates = await getCurrentBuyingGoldRates()

    return NextResponse.json(
      {
        rate22k: rates.rate22k,
        rate24k: rates.rate24k,
        updatedAt: rates.updatedAt,
      },
      {
        headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' },
      },
    )
  } catch {
    return NextResponse.json({ message: 'Rates are unavailable.' }, { status: 503 })
  }
}
