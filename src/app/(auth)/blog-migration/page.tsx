import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

import { AdminShell } from '../components/AdminShell'
import { MigrationDashboard } from './MigrationDashboard'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Blog Migration | Attica Gold Company',
}

export default async function BlogMigrationPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
  if (!session) redirect('/auth/login')

  return (
    <AdminShell title="Blog Migration">
      <MigrationDashboard />
    </AdminShell>
  )
}
