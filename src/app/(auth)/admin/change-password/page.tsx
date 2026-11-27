import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { KeyRound, LockKeyhole } from 'lucide-react'

import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { ADMIN_PASSWORD_MAX_BYTES, ADMIN_PASSWORD_MIN_LENGTH } from '@/lib/adminPasswordPolicy'
import { AdminShell } from '../../components/AdminShell'

export const metadata: Metadata = {
  title: 'Admin Change Password | Attica Gold Company',
}

const statusMessages = {
  current: 'Current password is incorrect.',
  invalid: `Use ${ADMIN_PASSWORD_MIN_LENGTH}-${ADMIN_PASSWORD_MAX_BYTES} UTF-8 bytes for the new password.`,
  mismatch: 'New password and confirm password must match.',
  missing: 'Admin account was not found.',
  saved: 'Password changed successfully.',
}

export default async function AdminChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: keyof typeof statusMessages }>
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const { status } = await searchParams
  const message = status ? statusMessages[status] : null

  return (
    <AdminShell title="Change Password">
      <section className="max-w-2xl rounded-md border border-[#edf0f2] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-[#eaf6f4] text-[#2f897a]">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-[#252837]">Password</h2>
            <p className="text-sm text-[#728196]">{session.email}</p>
          </div>
        </div>

        {status === 'saved' ? <ToastMessageOnLoad description={statusMessages.saved} /> : null}
        {message && status !== 'saved' ? (
          <ToastMessageOnLoad description={message} title="Error" type="error" />
        ) : null}
        {message && status !== 'saved' ? (
          <div
            className="mt-5 rounded-md border border-[#ffc0c0] bg-[#fff0f0] px-4 py-3 text-sm font-semibold text-[#a80e15]"
          >
            {message}
          </div>
        ) : null}

        <form action="/api/admin-password" className="mt-6 grid gap-4" method="post">
          <PasswordField label="Current password" name="currentPassword" />
          <PasswordField label="New password" minLength={ADMIN_PASSWORD_MIN_LENGTH} name="newPassword" />
          <PasswordField label="Confirm new password" minLength={ADMIN_PASSWORD_MIN_LENGTH} name="confirmPassword" />

          <button
            className="mt-2 h-11 w-fit rounded-md bg-[#2f897a] px-5 text-sm font-semibold text-white transition hover:bg-[#267467]"
            type="submit"
          >
            Change Password
          </button>
        </form>
      </section>
    </AdminShell>
  )
}

function PasswordField({
  label,
  minLength,
  name,
}: {
  label: string
  minLength?: number
  name: string
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-[#40516a]">
      {label}
      <span className="relative">
        <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa8b8]" />
        <input
          className="h-11 w-full rounded-md border border-[#ccd5df] pl-10 pr-4 text-sm text-[#293445] outline-none transition placeholder:text-[#9aa8b8] focus:border-[#2f897a] focus:ring-2 focus:ring-[#2f897a]/15"
          minLength={minLength}
          name={name}
          placeholder={label}
          required
          type="password"
        />
      </span>
    </label>
  )
}
