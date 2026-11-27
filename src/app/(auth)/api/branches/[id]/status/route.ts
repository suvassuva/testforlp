import { cookies } from 'next/headers'
import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { hasAdminPermission } from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (
    !hasAdminPermission({
      permission: 'branches_status',
      permissions: session.permissions,
      role: session.role,
    })
  ) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const branchId = Number.parseInt(id, 10)
  const body = (await request.json()) as { status?: unknown }
  const status = Number(body.status)

  if (!Number.isInteger(branchId) || branchId <= 0 || ![0, 1].includes(status)) {
    return NextResponse.json({ message: 'Invalid branch status' }, { status: 400 })
  }

  const result = await pool.query<{ id: number; status: number }>(
    'UPDATE public.branches SET status = $1 WHERE id = $2 RETURNING id, status',
    [status, branchId],
  )

  const branch = result.rows[0]

  if (!branch) {
    return NextResponse.json({ message: 'Branch not found' }, { status: 404 })
  }

  revalidateTag('pages-sitemap', 'max')

  return NextResponse.json(branch)
}
