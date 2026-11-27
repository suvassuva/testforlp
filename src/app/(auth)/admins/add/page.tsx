import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

import { AdminShell } from '../../components/AdminShell'
import { AddAdminForm } from './AddAdminForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Add Admin | Attica Gold Company',
}

export default async function AddAdminPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  return (
    <AdminShell title="Add Admin">
      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Add Admin</h1>
        </div>
        <AddAdminForm />
      </section>
    </AdminShell>
  )
}
