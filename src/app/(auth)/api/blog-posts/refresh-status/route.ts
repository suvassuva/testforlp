import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getBlogSheetData } from '@/lib/blogSheet'
import { GoogleSheetsError } from '@/lib/googleSheets'
import { refreshWordPressStatuses } from '@/lib/wordpressBlogStatus'

export const dynamic = 'force-dynamic'
export const maxDuration = 120

export async function POST() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  try {
    const data = await getBlogSheetData()
    const summary = await refreshWordPressStatuses(data)

    return NextResponse.json({
      message: `Checked ${summary.checked} sheet blogs against ${summary.wordpressItems} WordPress posts and pages.`,
      summary,
    })
  } catch (error) {
    const status = error instanceof GoogleSheetsError ? error.status : 500
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : 'Could not refresh WordPress blog statuses.',
      },
      { status },
    )
  }
}

