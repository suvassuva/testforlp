import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { hasAdminPermission } from '@/lib/adminPermissions'
import { deleteEnquiryRow } from '@/lib/enquiryForms'

export const dynamic = 'force-dynamic'

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function getEnquiryId(id: string) {
  const enquiryId = Number.parseInt(id, 10)
  return Number.isInteger(enquiryId) && enquiryId > 0 ? enquiryId : null
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (
    !hasAdminPermission({
      permission: 'forms_filter',
      permissions: session.permissions,
      role: session.role,
    })
  ) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const enquiryId = getEnquiryId(id)

  if (!enquiryId) {
    return NextResponse.json({ message: 'Invalid enquiry id' }, { status: 400 })
  }

  const deletedRow = await deleteEnquiryRow(enquiryId)

  if (!deletedRow) {
    return NextResponse.json({ message: 'Enquiry not found' }, { status: 404 })
  }

  return NextResponse.json({ id: deletedRow.id })
}
