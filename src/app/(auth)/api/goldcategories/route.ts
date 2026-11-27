import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { hasAdminPermission } from '@/lib/adminPermissions'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type GoldCategoryCreate = {
  icon?: unknown
  name?: unknown
}

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function stringValue(value: unknown) {
  return String(value ?? '').trim()
}

async function ensureGoldCategoriesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.goldcategories (
      id serial PRIMARY KEY,
      name varchar NOT NULL UNIQUE,
      icon varchar
    );
  `)
}

export async function POST(request: Request) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (
    !hasAdminPermission({
      permission: 'goldcategories_add',
      permissions: session.permissions,
      role: session.role,
    })
  ) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  await ensureGoldCategoriesTable()

  const body = (await request.json()) as GoldCategoryCreate
  const name = stringValue(body.name)
  const icon = stringValue(body.icon)

  if (!name) {
    return NextResponse.json({ message: 'Gold category name is required' }, { status: 400 })
  }

  try {
    const result = await pool.query(
      `INSERT INTO public.goldcategories (name, icon)
       VALUES ($1, $2)
       RETURNING id, name, COALESCE(icon, '') AS icon`,
      [name, icon],
    )

    return NextResponse.json(result.rows[0], { status: 201 })
  } catch {
    return NextResponse.json({ message: 'Gold category name must be unique' }, { status: 409 })
  }
}
