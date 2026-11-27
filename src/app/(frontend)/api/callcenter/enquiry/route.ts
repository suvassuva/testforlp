import { timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'

import {
  getEnquiryColumnsForForm,
  getEnquiryRows,
  isValidEnquiryDate,
} from '@/lib/enquiryForms'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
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

function isAuthorized(request: Request) {
  const apiSecret = process.env.ENQUIRY_API_SECRET
  const authorization = request.headers.get('authorization') || ''
  const [scheme, ...tokenParts] = authorization.split(' ')
  const token = tokenParts.join(' ')

  if (!apiSecret || scheme !== 'Bearer' || !token) {
    return false
  }

  const expected = Buffer.from(apiSecret)
  const actual = Buffer.from(token)

  return expected.length === actual.length && timingSafeEqual(expected, actual)
}
