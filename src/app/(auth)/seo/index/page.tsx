import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { AdminShell } from '../../components/AdminShell'
import { SeoManager } from './SeoManager'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'SEO Control Center | Attica Gold Company',
}

export default async function SeoPage() {
  const cookieStore = await cookies()
  if (!parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    redirect('/auth/login')
  }

  return (
    <AdminShell title="SEO Control Center">
      <SeoManager />
    </AdminShell>
  )
}
