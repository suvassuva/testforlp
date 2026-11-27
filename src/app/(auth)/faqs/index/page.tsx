import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { AdminShell } from '../../components/AdminShell'
import { FAQManager } from './FAQManager'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'FAQ Library | Attica Gold Company',
}

export default async function FAQPage() {
  const cookieStore = await cookies()
  if (!parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    redirect('/auth/login')
  }

  return (
    <AdminShell title="FAQ Library">
      <FAQManager />
    </AdminShell>
  )
}
