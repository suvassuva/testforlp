import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { KeyRound, LockKeyhole } from 'lucide-react'

import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'

export const metadata: Metadata = {
  title: 'Change Password | Attica Gold Company',
  description: 'Change your Attica Gold Company user account password.',
  robots: NOINDEX_FOLLOW_ROBOTS,
}

const statusMessages = {
  current: 'Current password is incorrect.',
  invalid: 'Enter a new password with at least 8 characters.',
  mismatch: 'New password and confirm password must match.',
  missing: 'User account was not found.',
  saved: 'Password changed successfully.',
  schema: 'The users table is missing password columns.',
}

export default async function ChangePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: keyof typeof statusMessages }>
}) {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/login')
  }

  const { status } = await searchParams
  const message = status ? statusMessages[status] : null

  return (
    <main className="bg-[#fff8ef] text-[#27211f]">
      <section className="container grid min-h-[calc(100vh-96px)] items-center gap-10 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#bd7b20]">
            Account security
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-tight text-neutral-950 md:text-6xl">
            Change password
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-neutral-600">
            Update your password regularly to keep your Attica Gold Company account secure.
          </p>
        </div>

        <section className="mx-auto w-full max-w-md rounded-lg border border-[#f0d7b8] bg-white p-7 shadow-[0_18px_45px_rgba(98,49,10,0.08)] sm:p-9">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-md bg-[#fff3e6] text-[#a80e15]">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-2xl font-bold text-neutral-950">Password</h2>
              <p className="mt-1 text-sm text-neutral-500">{session.email}</p>
            </div>
          </div>

          {status === 'saved' ? <ToastMessageOnLoad description={statusMessages.saved} /> : null}
          {message && status !== 'saved' ? (
            <div
              className="mt-5 rounded-md border border-[#ffc0c0] bg-[#fff0f0] px-4 py-3 text-sm font-semibold text-[#a80e15]"
            >
              {message}
            </div>
          ) : null}

          <form action="/api/user-password" className="mt-6 grid gap-4" method="post">
            <PasswordField label="Current password" name="currentPassword" />
            <PasswordField label="New password" minLength={8} name="newPassword" />
            <PasswordField label="Confirm new password" minLength={8} name="confirmPassword" />

            <button
              className="mt-2 h-12 rounded-md bg-[#a80e15] px-5 text-sm font-bold text-white transition hover:bg-[#870b11]"
              type="submit"
            >
              Change Password
            </button>
          </form>
        </section>
      </section>
    </main>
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
    <label className="grid gap-2 text-sm font-semibold text-neutral-700">
      {label}
      <span className="relative">
        <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          className="h-12 w-full rounded-md border border-neutral-300 pl-10 pr-4 text-sm outline-none transition focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15"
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
