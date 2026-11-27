import type { Metadata } from 'next'
import type React from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { Home, ImageIcon, Mail, Phone, UserRound } from 'lucide-react'

import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { ADMIN_SESSION_COOKIE, getAdminProfile, parseAdminSessionCookie } from '@/lib/adminAuth'
import { AdminShell } from '../../components/AdminShell'
import { ShowCatToggle } from './ShowCatToggle'

export const metadata: Metadata = {
  title: 'Admin Profile | Attica Gold Company',
}

const statusMessages = {
  invalid: 'Enter a valid admin email.',
  missing: 'Admin account was not found.',
  saved: 'Admin profile updated successfully.',
  upload: 'Profile image must be a JPG, PNG, or WebP file up to 5 MB.',
}

export default async function AdminProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: keyof typeof statusMessages }>
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const admin = await getAdminProfile(session.id)

  if (!admin) {
    redirect('/auth/login')
  }

  const { status } = await searchParams
  const message = status ? statusMessages[status] : null

  return (
    <AdminShell title="Admin Profile">
      <section className="max-w-2xl rounded-md border border-[#edf0f2] bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-[#252837]">Profile</h2>
        <p className="mt-1 text-sm text-[#728196]">
          Update the admin name and email shown in the dashboard.
        </p>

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

        <form
          action="/api/admin-profile"
          className="mt-6 grid gap-4"
          encType="multipart/form-data"
          method="post"
        >
          <ProfileField icon={<UserRound className="h-4 w-4" />} label="Name">
            <input
              className={inputClassName}
              defaultValue={admin.name || ''}
              name="name"
              placeholder="Enter admin name"
              type="text"
            />
          </ProfileField>

          <ProfileField icon={<Mail className="h-4 w-4" />} label="Email">
            <input
              className={inputClassName}
              defaultValue={admin.email}
              name="email"
              placeholder="Enter admin email"
              required
              type="email"
            />
          </ProfileField>

          <ProfileField icon={<Phone className="h-4 w-4" />} label="Phone">
            <input
              className={inputClassName}
              defaultValue={admin.phone || ''}
              name="phone"
              placeholder="Enter phone number"
              type="tel"
            />
          </ProfileField>

          <ProfileField icon={<ImageIcon className="h-4 w-4" />} label="Profile image">
            <input
              accept="image/jpeg,image/png,image/webp"
              className="w-full rounded-md border border-[#ccd5df] px-4 py-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-[#2f897a] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white focus:border-[#2f897a] focus:outline-none focus:ring-2 focus:ring-[#2f897a]/15"
              name="image"
              type="file"
            />
            {admin.image ? (
              <span>
                {/* eslint-disable-next-line @next/next/no-img-element -- Admin images are stored as public paths. */}
                <img
                  alt={`${admin.name || 'Admin'} profile`}
                  className="h-[100px] w-[100px] rounded-full border border-[#d8ebe8] object-cover"
                  src={admin.image}
                />
              </span>
            ) : null}
          </ProfileField>

          <ProfileField icon={<Home className="h-4 w-4" />} label="Address">
            <textarea
              className="min-h-28 w-full rounded-md border border-[#ccd5df] px-3 py-3 text-sm text-[#293445] outline-none transition placeholder:text-[#9aa8b8] focus:border-[#2f897a] focus:ring-2 focus:ring-[#2f897a]/15"
              defaultValue={admin.address || ''}
              name="address"
              placeholder="Enter address"
            />
          </ProfileField>

          <button
            className="mt-2 h-11 w-fit rounded-md bg-[#2f897a] px-5 text-sm font-semibold text-white transition hover:bg-[#267467]"
            type="submit"
          >
            Save Profile
          </button>
        </form>

        <div className="mt-6 border-t border-[#edf0f2] pt-6">
          <ShowCatToggle />
          <p className="mt-1 text-xs text-[#9aa8b8]">Saved to this browser only.</p>
        </div>
      </section>
    </AdminShell>
  )
}

const inputClassName =
  'h-11 w-full rounded-md border border-[#ccd5df] px-3 text-sm text-[#293445] outline-none transition placeholder:text-[#9aa8b8] focus:border-[#2f897a] focus:ring-2 focus:ring-[#2f897a]/15'

function ProfileField({
  children,
  icon,
  label,
}: {
  children: React.ReactNode
  icon: React.ReactNode
  label: string
}) {
  return (
    <label className="grid gap-2 text-sm font-semibold text-[#40516a]">
      <span className="flex items-center gap-2">
        <span className="text-[#2f897a]">{icon}</span>
        {label}
      </span>
      {children}
    </label>
  )
}
