import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { hasAdminPermission, type AdminPermission } from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type GoldCategoryUpdate = {
  icon?: unknown
  name?: unknown
}

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function getGoldCategoryId(id: string) {
  const categoryId = Number.parseInt(id, 10)
  return Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null
}

function stringValue(value: unknown) {
  return String(value ?? '').trim()
}

function canUseGoldCategoryAction(
  session: NonNullable<Awaited<ReturnType<typeof requireAdmin>>>,
  permission: AdminPermission,
) {
  return hasAdminPermission({
    permission,
    permissions: session.permissions,
    role: session.role,
  })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (!canUseGoldCategoryAction(session, 'goldcategories_edit')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const categoryId = getGoldCategoryId(id)

  if (!categoryId) {
    return NextResponse.json({ message: 'Invalid gold category id' }, { status: 400 })
  }

  const body = (await request.json()) as GoldCategoryUpdate
  const name = stringValue(body.name)
  const icon = stringValue(body.icon)

  if (!name) {
    return NextResponse.json({ message: 'Gold category name is required' }, { status: 400 })
  }

  try {
    const result = await pool.query(
      `UPDATE public.goldcategories
       SET name = $1,
           icon = $2
       WHERE id = $3
       RETURNING id, name, COALESCE(icon, '') AS icon`,
      [name, icon, categoryId],
    )
    const category = result.rows[0]

    if (!category) {
      return NextResponse.json({ message: 'Gold category not found' }, { status: 404 })
    }

    return NextResponse.json(category)
  } catch {
    return NextResponse.json({ message: 'Gold category name must be unique' }, { status: 409 })
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (!canUseGoldCategoryAction(session, 'goldcategories_delete')) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const categoryId = getGoldCategoryId(id)

  if (!categoryId) {
    return NextResponse.json({ message: 'Invalid gold category id' }, { status: 400 })
  }

  await pool.query('DELETE FROM public.product WHERE goldcategory_id = $1', [categoryId])

  const result = await pool.query('DELETE FROM public.goldcategories WHERE id = $1 RETURNING id', [categoryId])

  if (!result.rows[0]) {
    return NextResponse.json({ message: 'Gold category not found' }, { status: 404 })
  }

  return NextResponse.json({ id: categoryId })
}
