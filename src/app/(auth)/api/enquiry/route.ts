import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import {
  getEnquiryColumnsForForm,
  getEnquiryRows,
  isValidEnquiryDate,
} from '@/lib/enquiryForms'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const form = url.searchParams.get('form')?.trim() || ''
  const fromDate = url.searchParams.get('fromDate')?.trim() || ''
  const toDate = url.searchParams.get('toDate')?.trim() || ''

  if (!form) {
    return NextResponse.json({ message: 'Enquiry form is required' }, { status: 400 })
  }

  if (!fromDate || !toDate) {
    return NextResponse.json({ message: 'From Date and To Date are required' }, { status: 400 })
  }

  if (!isValidEnquiryDate(fromDate) || !isValidEnquiryDate(toDate)) {
    return NextResponse.json({ message: 'Dates must use YYYY-MM-DD format' }, { status: 400 })
  }

  if (fromDate > toDate) {
    return NextResponse.json({ message: 'From Date cannot be after To Date' }, { status: 400 })
  }

  const rows = await getEnquiryRows(form, fromDate, toDate)
  const columns = getEnquiryColumnsForForm(form)

  return NextResponse.json({ columns, rows })
}
