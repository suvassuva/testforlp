import bcrypt from 'bcryptjs'
import { Pool } from 'pg'

import {
  allAdminPermissions,
  normalizeAdminPermissions,
  normalizeAdminRole,
  type AdminPermission,
  type AdminRole,
} from './adminPermissions'
import { isValidAdminPassword } from './adminPasswordPolicy'

export type AdminRow = {
  address: string
  email: string
  id: number
  image: string
  name: string
  permissions: AdminPermission[]
  phone: string
  role: AdminRole
}

export type AdminStats = {
  total: number
  withImages: number
  withPhone: number
}

type AdminCreateInput = {
  email: string
  name: string
  password: string
}

type AdminUpdateInput = {
  email: string
  name: string
  password: string
  permissions: unknown
  role: string
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

let adminsTablePromise: Promise<unknown> | null = null

export function ensureAdminsTable() {
  adminsTablePromise =
    adminsTablePromise ||
    pool.query(`
      CREATE TABLE IF NOT EXISTS public.admins (
        id BIGSERIAL PRIMARY KEY,
        name VARCHAR(255),
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'custom',
        permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
        phone BIGINT,
        address TEXT,
        image VARCHAR(255),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE public.admins DROP COLUMN IF EXISTS password_hint;
      ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS role VARCHAR(50) NOT NULL DEFAULT 'custom';
      ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '[]'::jsonb;
      ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS phone BIGINT;
      ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS address TEXT;
      ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS image VARCHAR(255);
      ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
      ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
      CREATE UNIQUE INDEX IF NOT EXISTS admins_email_lower_uidx ON public.admins (lower(email));
    `)

  return adminsTablePromise
}

export async function getAdmins(): Promise<AdminRow[]> {
  await ensureAdminsTable()

  const result = await pool.query<AdminRow>(
    `SELECT
       id::int,
       COALESCE(name, '') AS name,
       email,
       CASE WHEN id = 1 THEN 'super_admin' ELSE COALESCE(NULLIF(role, ''), 'custom') END AS role,
       CASE
         WHEN id = 1 OR role = 'super_admin' THEN $1::jsonb
         ELSE COALESCE(permissions, '[]'::jsonb)
       END AS permissions,
       COALESCE(phone::text, '') AS phone,
       COALESCE(address, '') AS address,
       COALESCE(image, '') AS image
     FROM public.admins
     ORDER BY id ASC`,
    [JSON.stringify(allAdminPermissions)],
  )

  return result.rows.map((row) => ({
    ...row,
    permissions: normalizeAdminPermissions(row.permissions),
    role: normalizeAdminRole(row.role),
  }))
}

export async function getAdminStats(): Promise<AdminStats> {
  await ensureAdminsTable()

  const result = await pool.query<{ total: string; with_images: string; with_phone: string }>(
    `SELECT
       COUNT(*)::text AS total,
       COUNT(*) FILTER (WHERE phone IS NOT NULL)::text AS with_phone,
       COUNT(*) FILTER (WHERE NULLIF(trim(COALESCE(image, '')), '') IS NOT NULL)::text AS with_images
     FROM public.admins`,
  )
  const stats = result.rows[0]

  return {
    total: Number.parseInt(stats?.total || '0', 10),
    withImages: Number.parseInt(stats?.with_images || '0', 10),
    withPhone: Number.parseInt(stats?.with_phone || '0', 10),
  }
}

export async function createAdmin(input: AdminCreateInput) {
  await ensureAdminsTable()

  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !isValidAdminPassword(password)) {
    return { error: 'invalid' as const }
  }

  const passwordHash = await bcrypt.hash(password, 12)

  try {
    const result = await pool.query<AdminRow>(
      `INSERT INTO public.admins (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING
         id::int,
         COALESCE(name, '') AS name,
         email,
         CASE WHEN id = 1 THEN 'super_admin' ELSE COALESCE(NULLIF(role, ''), 'custom') END AS role,
         COALESCE(permissions, '[]'::jsonb) AS permissions,
         COALESCE(phone::text, '') AS phone,
         COALESCE(address, '') AS address,
         COALESCE(image, '') AS image`,
      [name, email, passwordHash],
    )

    return { admin: normalizeAdminRow(result.rows[0]) }
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      return { error: 'duplicate' as const }
    }

    throw error
  }
}

export async function updateAdmin(adminId: number, input: AdminUpdateInput) {
  await ensureAdminsTable()

  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password
  const role = normalizeAdminRole(input.role)
  const permissions = role === 'super_admin' ? allAdminPermissions : normalizeAdminPermissions(input.permissions)

  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'invalid' as const }
  }

  if (password && !isValidAdminPassword(password)) {
    return { error: 'password' as const }
  }

  const values: Array<number | string> = [name, email, role, JSON.stringify(permissions)]
  const updates = ['name = $1', 'email = $2', 'role = $3', 'permissions = $4::jsonb']

  if (password) {
    values.push(await bcrypt.hash(password, 12))
    updates.push(`password = $${values.length}`)
  }

  values.push(new Date().toISOString())
  updates.push(`updated_at = $${values.length}`)

  values.push(adminId)

  try {
    const result = await pool.query<AdminRow>(
      `UPDATE public.admins
       SET ${updates.join(', ')}
       WHERE id = $${values.length}
       RETURNING
         id::int,
         COALESCE(name, '') AS name,
         email,
         CASE WHEN id = 1 THEN 'super_admin' ELSE COALESCE(NULLIF(role, ''), 'custom') END AS role,
         COALESCE(permissions, '[]'::jsonb) AS permissions,
         COALESCE(phone::text, '') AS phone,
         COALESCE(address, '') AS address,
         COALESCE(image, '') AS image`,
      values,
    )
    const admin = result.rows[0]

    if (!admin) {
      return { error: 'missing' as const }
    }

    return { admin: normalizeAdminRow(admin) }
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      return { error: 'duplicate' as const }
    }

    throw error
  }
}

export async function deleteAdmin(adminId: number) {
  await ensureAdminsTable()

  const result = await pool.query<AdminRow>(
    `DELETE FROM public.admins
     WHERE id = $1
     RETURNING
       id::int,
       COALESCE(name, '') AS name,
       email,
       CASE WHEN id = 1 THEN 'super_admin' ELSE COALESCE(NULLIF(role, ''), 'custom') END AS role,
       COALESCE(permissions, '[]'::jsonb) AS permissions,
       COALESCE(phone::text, '') AS phone,
       COALESCE(address, '') AS address,
       COALESCE(image, '') AS image`,
    [adminId],
  )
  const admin = result.rows[0]

  if (!admin) {
    return { error: 'missing' as const }
  }

  return { admin: normalizeAdminRow(admin) }
}

function normalizeAdminRow(row: AdminRow): AdminRow {
  const role = normalizeAdminRole(row.role)

  return {
    ...row,
    permissions:
      row.id === 1 || role === 'super_admin'
        ? [...allAdminPermissions]
        : normalizeAdminPermissions(row.permissions),
    role: row.id === 1 ? 'super_admin' : role,
  }
}
