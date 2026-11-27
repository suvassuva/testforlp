import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { deleteAdmin, updateAdmin } from '@/lib/admins'
import { ADMIN_PASSWORD_MIN_LENGTH } from '@/lib/adminPasswordPolicy'

export const dynamic = 'force-dynamic'

type AdminUpdatePayload = {
  email?: unknown
  name?: unknown
  password?: unknown
  permissions?: unknown
  role?: unknown
}

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function getAdminId(id: string) {
  const adminId = Number.parseInt(id, 10)
  return Number.isInteger(adminId) && adminId > 0 ? adminId : null
}

function stringValue(value: unknown) {
  return String(value ?? '').trim()
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const adminId = getAdminId(id)

  if (!adminId) {
    return NextResponse.json({ message: 'Invalid admin id' }, { status: 400 })
  }

  const body = (await request.json()) as AdminUpdatePayload
  const result = await updateAdmin(adminId, {
    email: stringValue(body.email),
    name: stringValue(body.name),
    password: String(body.password ?? ''),
    permissions: body.permissions,
    role: stringValue(body.role),
  })

  if ('admin' in result) {
    return NextResponse.json(result.admin)
  }

  const messages = {
    duplicate: 'Admin email already exists',
    invalid: 'Enter a valid name and email',
    missing: 'Admin not found',
    password: `Password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters and at most 72 UTF-8 bytes`,
  }
  const status = result.error === 'missing' ? 404 : 400

  return NextResponse.json({ message: messages[result.error] }, { status })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const adminId = getAdminId(id)

  if (!adminId) {
    return NextResponse.json({ message: 'Invalid admin id' }, { status: 400 })
  }

  if (adminId === session.id) {
    return NextResponse.json({ message: 'You cannot delete your own admin account' }, { status: 400 })
  }

  const result = await deleteAdmin(adminId)

  if ('admin' in result) {
    return NextResponse.json(result.admin)
  }

  return NextResponse.json({ message: 'Admin not found' }, { status: 404 })
}
