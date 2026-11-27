import type { Metadata } from 'next'
import type React from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { Home, ImageIcon, Mail, Phone, UserRound } from 'lucide-react'

import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { getUserProfile, parseUserSessionCookie, USER_SESSION_COOKIE } from '@/lib/adminAuth'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'

export const metadata: Metadata = {
  title: 'Profile | Attica Gold Company',
  description: 'Manage your Attica Gold Company user profile.',
  robots: NOINDEX_FOLLOW_ROBOTS,
}

const statusMessages = {
  missing: 'User account was not found.',
  saved: 'Profile updated successfully.',
  schema: 'The users table is missing profile columns.',
  upload: 'Profile image must be a JPG, PNG, or WebP file up to 5 MB.',
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: keyof typeof statusMessages }>
}) {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/login')
  }

  const profile = await getUserProfile(session.id)

  if (!profile) {
    redirect('/login')
  }

  const { status } = await searchParams
  const message = status ? statusMessages[status] : null

  return (
    <main className="bg-[#fff8ef] text-[#27211f]">
      <section className="container grid min-h-[calc(100vh-96px)] items-center gap-10 py-14 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#bd7b20]">
            Your account
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-tight text-neutral-950 md:text-6xl">
            Manage your profile
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-neutral-600">
            Keep your contact information updated for a smoother Attica Gold Company experience.
          </p>
        </div>

        <section className="mx-auto w-full max-w-xl rounded-lg border border-[#f0d7b8] bg-white p-7 shadow-[0_18px_45px_rgba(98,49,10,0.08)] sm:p-9">
          <h2 className="text-2xl font-bold text-neutral-950">Profile</h2>
          <p className="mt-2 text-sm text-neutral-500">{profile.email}</p>

          {status === 'saved' ? <ToastMessageOnLoad description={statusMessages.saved} /> : null}
          {message && status !== 'saved' ? (
            <div
              className="mt-5 rounded-md border border-[#ffc0c0] bg-[#fff0f0] px-4 py-3 text-sm font-semibold text-[#a80e15]"
            >
              {message}
            </div>
          ) : null}

          <form
            action="/api/user-profile"
            className="mt-6 grid gap-4"
            encType="multipart/form-data"
            method="post"
          >
            <ProfileField icon={<UserRound className="h-4 w-4" />} label="Name">
              <input
                className={inputClassName}
                defaultValue={profile.name || ''}
                name="name"
                placeholder="Enter your name"
                type="text"
              />
            </ProfileField>

            <ProfileField icon={<Mail className="h-4 w-4" />} label="Email address">
              <input className={`${inputClassName} bg-neutral-50`} disabled value={profile.email} />
            </ProfileField>

            <ProfileField icon={<Phone className="h-4 w-4" />} label="Phone">
              <input
                className={inputClassName}
                defaultValue={profile.phone || ''}
                name="phone"
                placeholder="Enter your phone number"
                type="tel"
              />
            </ProfileField>

            <ProfileField icon={<ImageIcon className="h-4 w-4" />} label="Profile image">
              <input
                accept="image/jpeg,image/png,image/webp"
                className="w-full rounded-md border border-neutral-300 px-4 py-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-[#a80e15] file:px-4 file:py-2 file:text-sm file:font-bold file:text-white focus:border-[#a80e15] focus:outline-none focus:ring-2 focus:ring-[#a80e15]/15"
                name="image"
                type="file"
              />
              {profile.image ? (
                <span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Profile image values can include legacy external URLs. */}
                  <img
                    alt={`${profile.name || 'User'} profile`}
                    className="h-[100px] w-[100px] rounded-full border border-[#f0d7b8] object-cover"
                    src={profile.image}
                  />
                </span>
              ) : null}
            </ProfileField>

            <ProfileField icon={<Home className="h-4 w-4" />} label="Address">
              <textarea
                className="min-h-28 w-full rounded-md border border-neutral-300 px-4 py-3 text-sm outline-none transition focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15"
                defaultValue={profile.address || ''}
                name="address"
                placeholder="Enter your address"
              />
            </ProfileField>

            <button
              className="mt-2 h-12 rounded-md bg-[#a80e15] px-5 text-sm font-bold text-white transition hover:bg-[#870b11]"
              type="submit"
            >
              Save Profile
            </button>
          </form>
        </section>
      </section>
    </main>
  )
}

const inputClassName =
  'h-12 w-full rounded-md border border-neutral-300 px-4 text-sm outline-none transition focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15'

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
    <label className="grid gap-2 text-sm font-semibold text-neutral-700">
      <span className="flex items-center gap-2">
        <span className="text-[#a80e15]">{icon}</span>
        {label}
      </span>
      {children}
    </label>
  )
}
