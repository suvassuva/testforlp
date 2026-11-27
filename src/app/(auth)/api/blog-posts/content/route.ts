import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getReviewArticle } from '@/lib/blogReview'
import { GoogleSheetsError } from '@/lib/googleSheets'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  try {
    const sourceId = new URL(request.url).searchParams.get('sourceId')?.trim()
    if (!sourceId) {
      return NextResponse.json({ message: 'A source blog id is required.' }, { status: 422 })
    }

    return NextResponse.json(await getReviewArticle(sourceId))
  } catch (error) {
    if (error instanceof GoogleSheetsError) {
      return NextResponse.json({ message: error.message }, { status: error.status })
    }

    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Could not load the source article.' },
      { status: 500 },
    )
  }
}
