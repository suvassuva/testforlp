import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { createAdmin } from '@/lib/admins'
import { ADMIN_PASSWORD_MIN_LENGTH } from '@/lib/adminPasswordPolicy'

export const dynamic = 'force-dynamic'

type AdminCreatePayload = {
  email?: unknown
  name?: unknown
  password?: unknown
}

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function stringValue(value: unknown) {
  return String(value ?? '').trim()
}

export async function POST(request: Request) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as AdminCreatePayload
  const result = await createAdmin({
    email: stringValue(body.email),
    name: stringValue(body.name),
    password: String(body.password ?? ''),
  })

  if ('admin' in result) {
    return NextResponse.json(result.admin, { status: 201 })
  }

  const messages = {
    duplicate: 'Admin email already exists',
    invalid: `Enter a valid name, email, and password of at least ${ADMIN_PASSWORD_MIN_LENGTH} characters`,
  }

  return NextResponse.json({ message: messages[result.error] }, { status: 400 })
}
