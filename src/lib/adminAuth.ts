import bcrypt from 'bcryptjs'
import { createHmac, timingSafeEqual } from 'crypto'
import { Pool, type PoolClient } from 'pg'

import {
  allAdminPermissions,
  normalizeAdminPermissions,
  normalizeAdminRole,
  type AdminPermission,
  type AdminRole,
} from './adminPermissions'
import type { GoogleProfile } from './googleAuth'
import { isValidAdminPassword } from './adminPasswordPolicy'
import { getAdminSessionSecret } from './adminSessionSecret'
import { ADMIN_SESSION_MAX_AGE_SECONDS } from './adminSecurity'

export const ADMIN_SESSION_COOKIE = 'attica_admin_session'
export const USER_SESSION_COOKIE = 'attica_user_session'

type AdminRow = {
  address?: string | null
  id: string
  email: string
  image?: string | null
  name: string | null
  password: string
  phone?: string | null
  permissions?: AdminPermission[] | null
  role?: AdminRole | null
}

type UserAuthRow = {
  id: string
  email: string
  google_picture?: string | null
  google_sub?: string | null
  name: string | null
  password?: string | null
  hash?: string | null
  address?: string | null
  image?: string | null
  phone?: string | null
}

export type AdminSession = {
  id: number
  email: string
  name: string | null
  permissions?: AdminPermission[]
  role?: AdminRole
}

export type AdminProfile = AdminSession & {
  address: string | null
  image: string | null
  phone: string | null
}

export type UserProfile = AdminSession & {
  address: string | null
  image: string | null
  phone: string | null
}

declare global {
  var atticaAdminPool: Pool | undefined
  var atticaAdminLoginAttemptsTablePromise: Promise<unknown> | undefined
  var atticaAdminProfileColumnsPromise: Promise<unknown> | undefined
}

const DUMMY_ADMIN_PASSWORD_HASH = '$2b$12$hsTYkEE5wupNDWp8MT8oQOjK4L5yfE27ujavuU1BZBes1VpjZ507m'
const ADMIN_LOGIN_LOCK_SECONDS = 15 * 60
const ADMIN_LOGIN_WINDOW_SECONDS = 15 * 60

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }

  globalThis.atticaAdminPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
  })

  return globalThis.atticaAdminPool
}

async function getTableColumns(tableName: string) {
  const result = await getPool().query<{ column_name: string }>(
    `SELECT column_name
     FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = $1`,
    [tableName],
  )

  return new Set(result.rows.map((row) => row.column_name))
}

async function ensureAdminProfileColumns() {
  globalThis.atticaAdminProfileColumnsPromise ??= getPool().query(`
    ALTER TABLE public.admins DROP COLUMN IF EXISTS password_hint;
    ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS phone BIGINT;
    ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS address TEXT;
    ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS image VARCHAR(255);
    ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS role VARCHAR(50) NOT NULL DEFAULT 'custom';
    ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '[]'::jsonb;
  `)

  await globalThis.atticaAdminProfileColumnsPromise
}

function base64Url(value: string) {
  return Buffer.from(value).toString('base64url')
}

type SessionKind = 'admin' | 'user'

// The session kind is part of the signed message, so a customer cookie can
// never be replayed as an admin cookie (or the other way round).
function sign(value: string, kind: SessionKind) {
  return createHmac('sha256', getAdminSessionSecret()).update(`${kind}:${value}`).digest('base64url')
}

function loginAttemptKey(scope: 'account' | 'ip', value: string) {
  return createHmac('sha256', getAdminSessionSecret())
    .update(`${scope}:${value.trim().toLowerCase()}`)
    .digest('base64url')
}

async function ensureAdminLoginAttemptsTable() {
  globalThis.atticaAdminLoginAttemptsTablePromise ??= getPool().query(`
    CREATE TABLE IF NOT EXISTS public.admin_login_attempts (
      attempt_key VARCHAR(64) PRIMARY KEY,
      failure_count INTEGER NOT NULL DEFAULT 0,
      window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      locked_until TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS admin_login_attempts_updated_at_idx
      ON public.admin_login_attempts (updated_at);
  `)

  await globalThis.atticaAdminLoginAttemptsTablePromise
}

export async function getAdminLoginThrottle(email: string, ipAddress: string) {
  await ensureAdminLoginAttemptsTable()

  const keys = [loginAttemptKey('account', email), loginAttemptKey('ip', ipAddress)]
  const result = await getPool().query<{ retry_after: string | null }>(
    `SELECT CEIL(EXTRACT(EPOCH FROM (MAX(locked_until) - NOW())))::text AS retry_after
     FROM public.admin_login_attempts
     WHERE attempt_key = ANY($1::varchar[]) AND locked_until > NOW()`,
    [keys],
  )

  const retryAfter = Number.parseInt(result.rows[0]?.retry_after || '0', 10)
  return Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 0
}

export async function recordAdminLoginFailure(email: string, ipAddress: string) {
  await ensureAdminLoginAttemptsTable()

  const client = await getPool().connect()

  try {
    await client.query('BEGIN')
    await incrementLoginFailures(client, loginAttemptKey('account', email), 5)
    await incrementLoginFailures(client, loginAttemptKey('ip', ipAddress), 30)
    await client.query(
      `DELETE FROM public.admin_login_attempts
       WHERE updated_at < NOW() - INTERVAL '7 days'`,
    )
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function clearAdminLoginFailures(email: string) {
  await ensureAdminLoginAttemptsTable()
  await getPool().query('DELETE FROM public.admin_login_attempts WHERE attempt_key = $1', [
    loginAttemptKey('account', email),
  ])
}

async function incrementLoginFailures(
  client: PoolClient,
  attemptKey: string,
  threshold: number,
) {
  await client.query(
    `INSERT INTO public.admin_login_attempts
       (attempt_key, failure_count, window_started_at, locked_until, updated_at)
     VALUES ($1, 1, NOW(), NULL, NOW())
     ON CONFLICT (attempt_key) DO UPDATE SET
       failure_count = CASE
         WHEN admin_login_attempts.window_started_at < NOW() - ($2 * INTERVAL '1 second') THEN 1
         ELSE admin_login_attempts.failure_count + 1
       END,
       window_started_at = CASE
         WHEN admin_login_attempts.window_started_at < NOW() - ($2 * INTERVAL '1 second') THEN NOW()
         ELSE admin_login_attempts.window_started_at
       END,
       locked_until = CASE
         WHEN (CASE
           WHEN admin_login_attempts.window_started_at < NOW() - ($2 * INTERVAL '1 second') THEN 1
           ELSE admin_login_attempts.failure_count + 1
         END) >= $3 THEN NOW() + ($4 * INTERVAL '1 second')
         ELSE NULL
       END,
       updated_at = NOW()`,
    [attemptKey, ADMIN_LOGIN_WINDOW_SECONDS, threshold, ADMIN_LOGIN_LOCK_SECONDS],
  )
}

export async function verifyAdminCredentials(
  email: string,
  password: string,
): Promise<AdminSession | null> {
  await ensureAdminProfileColumns()

  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail || !password || normalizedEmail.length > 254 || Buffer.byteLength(password, 'utf8') > 72) {
    return null
  }

  const result = await getPool().query<AdminRow>(
    `SELECT
       id::text,
       name,
       email,
       password,
       CASE WHEN id = 1 THEN 'super_admin' ELSE COALESCE(NULLIF(role, ''), 'custom') END AS role,
       CASE
         WHEN id = 1 OR role = 'super_admin' THEN $2::jsonb
         ELSE COALESCE(permissions, '[]'::jsonb)
       END AS permissions
     FROM public.admins
     WHERE lower(email) = $1
     LIMIT 1`,
    [normalizedEmail, JSON.stringify(allAdminPermissions)],
  )
  const admin = result.rows[0]

  const hash = (admin?.password || DUMMY_ADMIN_PASSWORD_HASH).replace(/^\$2y\$/, '$2a$')
  const isValid = await bcrypt.compare(password, hash)

  if (!admin || !isValid) {
    return null
  }

  return {
    id: Number(admin.id),
    email: admin.email,
    name: admin.name,
    permissions: normalizeAdminPermissions(admin.permissions),
    role: normalizeAdminRole(admin.role),
  }
}

export async function getAdminProfile(adminId: number): Promise<AdminProfile | null> {
  await ensureAdminProfileColumns()

  const columns = await getTableColumns('admins')
  const phoneColumn = columns.has('phone') ? 'phone::text AS phone' : 'NULL AS phone'
  const addressColumn = columns.has('address') ? 'address' : 'NULL AS address'
  const imageColumn = columns.has('image') ? 'image' : 'NULL AS image'
  const result = await getPool().query<AdminRow>(
    `SELECT id::text, name, email, password, ${phoneColumn}, ${addressColumn}, ${imageColumn}
     FROM public.admins
     WHERE id = $1
     LIMIT 1`,
    [adminId],
  )
  const admin = result.rows[0]

  if (!admin) {
    return null
  }

  return {
    id: Number(admin.id),
    address: admin.address ?? null,
    email: admin.email,
    image: admin.image ?? null,
    name: admin.name,
    phone: admin.phone ?? null,
  }
}

export async function updateAdminProfile({
  address,
  adminId,
  email,
  image,
  name,
  phone,
}: {
  address: string
  adminId: number
  email: string
  image: string
  name: string
  phone: string
}) {
  await ensureAdminProfileColumns()

  const normalizedEmail = email.trim().toLowerCase()

  if (!normalizedEmail) {
    return { error: 'invalid' as const }
  }

  const values: Array<number | string | null> = [name.trim() || null, normalizedEmail]
  const updates = ['name = $1', 'email = $2']
  const columns = await getTableColumns('admins')

  if (columns.has('phone')) {
    const phoneValue = phone.replace(/\D/g, '')
    values.push(phoneValue || null)
    updates.push(`phone = $${values.length}`)
  }

  if (columns.has('address')) {
    values.push(address.trim() || null)
    updates.push(`address = $${values.length}`)
  }

  if (columns.has('image')) {
    values.push(image.trim() || null)
    updates.push(`image = $${values.length}`)
  }

  if (columns.has('updated_at')) {
    values.push(new Date().toISOString())
    updates.push(`updated_at = $${values.length}`)
  }

  values.push(adminId)
  const result = await getPool().query<AdminRow>(
    `UPDATE public.admins
     SET ${updates.join(', ')}
     WHERE id = $${values.length}
     RETURNING
       id::text,
       name,
       email,
       password,
       CASE WHEN id = 1 THEN 'super_admin' ELSE COALESCE(NULLIF(role, ''), 'custom') END AS role,
       COALESCE(permissions, '[]'::jsonb) AS permissions`,
    values,
  )
  const admin = result.rows[0]

  if (!admin) {
    return { error: 'missing' as const }
  }

  return {
    admin: {
      id: Number(admin.id),
      email: admin.email,
      name: admin.name,
      permissions: normalizeAdminPermissions(admin.permissions),
      role: normalizeAdminRole(admin.role),
    },
  }
}

export async function changeAdminPassword({
  adminId,
  currentPassword,
  newPassword,
}: {
  adminId: number
  currentPassword: string
  newPassword: string
}) {
  if (!currentPassword || !isValidAdminPassword(newPassword)) {
    return { error: 'invalid' as const }
  }

  const adminResult = await getPool().query<AdminRow>(
    'SELECT id::text, name, email, password FROM public.admins WHERE id = $1 LIMIT 1',
    [adminId],
  )
  const admin = adminResult.rows[0]

  if (!admin?.password) {
    return { error: 'missing' as const }
  }

  const isValid = await bcrypt.compare(currentPassword, admin.password.replace(/^\$2y\$/, '$2a$'))

  if (!isValid) {
    return { error: 'current' as const }
  }

  const columns = await getTableColumns('admins')
  const newPasswordHash = await bcrypt.hash(newPassword, 12)
  const values: Array<number | string> = [newPasswordHash]
  const updates = ['password = $1']

  if (columns.has('updated_at')) {
    values.push(new Date().toISOString())
    updates.push(`updated_at = $${values.length}`)
  }

  values.push(adminId)
  await getPool().query(
    `UPDATE public.admins
     SET ${updates.join(', ')}
     WHERE id = $${values.length}`,
    values,
  )

  return { success: true as const }
}

export async function verifyUserCredentials(
  email: string,
  password: string,
): Promise<AdminSession | null> {
  const columns = await getTableColumns('users')

  if (!columns.has('email') || (!columns.has('password') && !columns.has('hash'))) {
    return null
  }

  const passwordColumn = columns.has('password') ? 'password' : 'NULL AS password'
  const hashColumn = columns.has('hash') ? 'hash' : 'NULL AS hash'
  const result = await getPool().query<UserAuthRow>(
    `SELECT id::text, name, email, ${passwordColumn}, ${hashColumn}
     FROM public.users
     WHERE lower(email) = $1
     LIMIT 1`,
    [email],
  )
  const user = result.rows[0]
  const storedPassword = user?.password || user?.hash

  if (!user || !storedPassword) {
    return null
  }

  const hash = storedPassword.replace(/^\$2y\$/, '$2a$')
  const isValid = await bcrypt.compare(password, hash)

  if (!isValid) {
    return null
  }

  return {
    id: Number(user.id),
    email: user.email,
    name: user.name,
  }
}

export async function registerUserCredentials({
  email,
  name,
  password,
}: {
  email: string
  name: string
  password: string
}) {
  const normalizedEmail = email.trim().toLowerCase()
  const displayName = name.trim()

  if (!displayName || !normalizedEmail || !password || password.length < 8) {
    return { error: 'invalid' as const }
  }

  const columns = await getTableColumns('users')

  if (
    !columns.has('name') ||
    !columns.has('email') ||
    (!columns.has('password') && !columns.has('hash'))
  ) {
    return { error: 'schema' as const }
  }

  const existing = await getPool().query(
    'SELECT id FROM public.users WHERE lower(email) = $1 LIMIT 1',
    [normalizedEmail],
  )

  if (existing.rowCount) {
    return { error: 'exists' as const }
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const passwordColumn = columns.has('password') ? 'password' : 'hash'
  const columnNames = ['name', 'email', passwordColumn]
  const values = [displayName, normalizedEmail, passwordHash]

  if (columns.has('created_at')) {
    columnNames.push('created_at')
    values.push(new Date().toISOString())
  }

  if (columns.has('updated_at')) {
    columnNames.push('updated_at')
    values.push(new Date().toISOString())
  }

  const placeholders = values.map((_, index) => `$${index + 1}`).join(', ')
  const result = await getPool().query<UserAuthRow>(
    `INSERT INTO public.users (${columnNames.join(', ')})
     VALUES (${placeholders})
     RETURNING id::text, name, email`,
    values,
  )
  const user = result.rows[0]

  return {
    user: {
      id: Number(user.id),
      email: user.email,
      name: user.name,
    },
  }
}

export async function loginOrLinkGoogleUser(profile: GoogleProfile): Promise<AdminSession | null> {
  const columns = await getTableColumns('users')

  if (!columns.has('id') || !columns.has('email')) {
    return null
  }

  const googleSubColumn = columns.has('google_sub') ? 'google_sub' : 'NULL AS google_sub'
  const result = await getPool().query<UserAuthRow>(
    `SELECT id::text, name, email, ${googleSubColumn}
     FROM public.users
     WHERE ${columns.has('google_sub') ? 'google_sub = $1 OR' : ''} lower(email) = $2
     LIMIT 1`,
    [profile.sub, profile.email],
  )
  const user = result.rows[0]

  if (!user) {
    return null
  }

  const updates: string[] = []
  const values: Array<number | string | boolean | null> = []

  if (columns.has('google_sub') && !user.google_sub) {
    values.push(profile.sub)
    updates.push(`google_sub = $${values.length}`)
  }

  if (columns.has('google_email_verified')) {
    values.push(profile.emailVerified)
    updates.push(`google_email_verified = $${values.length}`)
  }

  if (columns.has('google_picture')) {
    values.push(profile.picture)
    updates.push(`google_picture = $${values.length}`)
  }

  if (columns.has('name') && !user.name) {
    values.push(profile.name)
    updates.push(`name = $${values.length}`)
  }

  if (columns.has('updated_at')) {
    values.push(new Date().toISOString())
    updates.push(`updated_at = $${values.length}`)
  }

  if (updates.length) {
    values.push(Number(user.id))
    await getPool().query(
      `UPDATE public.users
       SET ${updates.join(', ')}
       WHERE id = $${values.length}`,
      values,
    )
  }

  return {
    id: Number(user.id),
    email: user.email,
    name: user.name || profile.name,
  }
}

export async function registerGoogleUserWithPassword({
  password,
  profile,
}: {
  password: string
  profile: GoogleProfile
}) {
  if (!password || password.length < 8) {
    return { error: 'invalid' as const }
  }

  const columns = await getTableColumns('users')

  if (
    !columns.has('name') ||
    !columns.has('email') ||
    (!columns.has('password') && !columns.has('hash'))
  ) {
    return { error: 'schema' as const }
  }

  const existing = await getPool().query(
    `SELECT id FROM public.users
     WHERE lower(email) = $1 ${columns.has('google_sub') ? 'OR google_sub = $2' : ''}
     LIMIT 1`,
    columns.has('google_sub') ? [profile.email, profile.sub] : [profile.email],
  )

  if (existing.rowCount) {
    return { error: 'exists' as const }
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const passwordColumn = columns.has('password') ? 'password' : 'hash'
  const columnNames = ['name', 'email', passwordColumn]
  const values: Array<string | boolean | null> = [profile.name, profile.email, passwordHash]

  if (columns.has('google_sub')) {
    columnNames.push('google_sub')
    values.push(profile.sub)
  }

  if (columns.has('google_picture')) {
    columnNames.push('google_picture')
    values.push(profile.picture)
  }

  if (columns.has('google_email_verified')) {
    columnNames.push('google_email_verified')
    values.push(profile.emailVerified)
  }

  if (columns.has('created_at')) {
    columnNames.push('created_at')
    values.push(new Date().toISOString())
  }

  if (columns.has('updated_at')) {
    columnNames.push('updated_at')
    values.push(new Date().toISOString())
  }

  const placeholders = values.map((_, index) => `$${index + 1}`).join(', ')
  const result = await getPool().query<UserAuthRow>(
    `INSERT INTO public.users (${columnNames.join(', ')})
     VALUES (${placeholders})
     RETURNING id::text, name, email`,
    values,
  )
  const user = result.rows[0]

  return {
    user: {
      id: Number(user.id),
      email: user.email,
      name: user.name,
    },
  }
}

export async function getUserProfile(userId: number): Promise<UserProfile | null> {
  const columns = await getTableColumns('users')

  if (!columns.has('id') || !columns.has('email')) {
    return null
  }

  const nameColumn = columns.has('name') ? 'name' : 'NULL AS name'
  const phoneColumn = columns.has('phone') ? 'phone::text AS phone' : 'NULL AS phone'
  const addressColumn = columns.has('address') ? 'address' : 'NULL AS address'
  const imageColumn = columns.has('image') ? 'image' : 'NULL AS image'
  const result = await getPool().query<UserAuthRow>(
    `SELECT id::text, email, ${nameColumn}, ${phoneColumn}, ${addressColumn}, ${imageColumn}
     FROM public.users
     WHERE id = $1
     LIMIT 1`,
    [userId],
  )
  const user = result.rows[0]

  if (!user) {
    return null
  }

  return {
    id: Number(user.id),
    address: user.address ?? null,
    email: user.email,
    image: user.image ?? null,
    name: user.name ?? null,
    phone: user.phone ?? null,
  }
}

export async function updateUserProfile({
  address,
  image,
  name,
  phone,
  userId,
}: {
  address: string
  image: string
  name: string
  phone: string
  userId: number
}) {
  const columns = await getTableColumns('users')
  const updates: string[] = []
  const values: Array<number | string | null> = []

  if (columns.has('name')) {
    values.push(name.trim() || null)
    updates.push(`name = $${values.length}`)
  }

  if (columns.has('phone')) {
    const phoneValue = phone.replace(/\D/g, '')
    values.push(phoneValue || null)
    updates.push(`phone = $${values.length}`)
  }

  if (columns.has('address')) {
    values.push(address.trim() || null)
    updates.push(`address = $${values.length}`)
  }

  if (columns.has('image')) {
    values.push(image.trim() || null)
    updates.push(`image = $${values.length}`)
  }

  if (columns.has('updated_at')) {
    values.push(new Date().toISOString())
    updates.push(`updated_at = $${values.length}`)
  }

  if (!updates.length) {
    return { error: 'schema' as const }
  }

  values.push(userId)
  const result = await getPool().query(
    `UPDATE public.users
     SET ${updates.join(', ')}
     WHERE id = $${values.length}`,
    values,
  )

  return result.rowCount ? { success: true as const } : { error: 'missing' as const }
}

export async function changeUserPassword({
  currentPassword,
  newPassword,
  userId,
}: {
  currentPassword: string
  newPassword: string
  userId: number
}) {
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    return { error: 'invalid' as const }
  }

  const columns = await getTableColumns('users')

  if (!columns.has('email') || (!columns.has('password') && !columns.has('hash'))) {
    return { error: 'schema' as const }
  }

  const passwordColumn = columns.has('password') ? 'password' : 'NULL AS password'
  const hashColumn = columns.has('hash') ? 'hash' : 'NULL AS hash'
  const userResult = await getPool().query<UserAuthRow>(
    `SELECT id::text, email, name, ${passwordColumn}, ${hashColumn}
     FROM public.users
     WHERE id = $1
     LIMIT 1`,
    [userId],
  )
  const user = userResult.rows[0]
  const storedPassword = user?.password || user?.hash

  if (!user || !storedPassword) {
    return { error: 'missing' as const }
  }

  const isValid = await bcrypt.compare(currentPassword, storedPassword.replace(/^\$2y\$/, '$2a$'))

  if (!isValid) {
    return { error: 'current' as const }
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 12)
  const targetPasswordColumn = columns.has('password') ? 'password' : 'hash'
  const values: Array<number | string> = [newPasswordHash]
  const updates = [`${targetPasswordColumn} = $1`]

  if (columns.has('updated_at')) {
    values.push(new Date().toISOString())
    updates.push(`updated_at = $${values.length}`)
  }

  values.push(userId)
  await getPool().query(
    `UPDATE public.users
     SET ${updates.join(', ')}
     WHERE id = $${values.length}`,
    values,
  )

  return { success: true as const }
}

function createSessionCookie(admin: AdminSession, maxAgeSeconds: number, kind: SessionKind) {
  const role = kind === 'admin' && admin.id === 1 ? 'super_admin' : normalizeAdminRole(admin.role)
  const permissions =
    kind !== 'admin'
      ? []
      : role === 'super_admin'
        ? allAdminPermissions
        : normalizeAdminPermissions(admin.permissions)
  const payload = {
    kind,
    id: admin.id,
    email: admin.email,
    name: admin.name,
    permissions,
    role: kind === 'admin' ? role : 'custom',
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds,
  }
  const encodedPayload = base64Url(JSON.stringify(payload))

  return `${encodedPayload}.${sign(encodedPayload, kind)}`
}

export function createAdminSessionCookie(admin: AdminSession) {
  return createSessionCookie(admin, ADMIN_SESSION_MAX_AGE_SECONDS, 'admin')
}

export function createUserSessionCookie(user: AdminSession) {
  return createSessionCookie(user, 60 * 60 * 8, 'user')
}

export function parseAdminSessionCookie(value?: string): AdminSession | null {
  return parseSessionCookie(value, 'admin')
}

export function parseUserSessionCookie(value?: string): AdminSession | null {
  return parseSessionCookie(value, 'user')
}

function parseSessionCookie(value: string | undefined, kind: SessionKind): AdminSession | null {
  if (!value) {
    return null
  }

  const [encodedPayload, signature] = value.split('.')

  if (!encodedPayload || !signature) {
    return null
  }

  const expectedSignature = sign(encodedPayload, kind)
  const signatureBuffer = Buffer.from(signature)
  const expectedSignatureBuffer = Buffer.from(expectedSignature)

  if (
    signatureBuffer.length !== expectedSignatureBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedSignatureBuffer)
  ) {
    return null
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as AdminSession & {
      exp?: number
      kind?: unknown
    }

    if (
      !payload.id ||
      !payload.email ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000) ||
      payload.kind !== kind
    ) {
      return null
    }

    return {
      id: payload.id,
      email: payload.email,
      name: payload.name ?? null,
      permissions:
        kind !== 'admin'
          ? []
          : payload.id === 1 || payload.role === 'super_admin'
            ? [...allAdminPermissions]
            : normalizeAdminPermissions(payload.permissions),
      role:
        kind !== 'admin'
          ? 'custom'
          : payload.id === 1
            ? 'super_admin'
            : normalizeAdminRole(payload.role),
    }
  } catch {
    return null
  }
}
