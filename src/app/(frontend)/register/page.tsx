import { isSafeRelativePath } from '@/utilities/redirectToPath'
import type { Metadata } from 'next'
import Link from 'next/link'

import { LockKeyhole, Mail, UserRound } from 'lucide-react'

import { GoogleLogo } from '@/components/GoogleLogo'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'

export const metadata: Metadata = {
  title: 'Register | Attica Gold Company',
  description: 'Create your Attica Gold Company user account.',
  robots: NOINDEX_FOLLOW_ROBOTS,
}

const errorMessages = {
  exists: 'An account already exists with this email address.',
  google_expired: 'Google sign-up expired. Please try again.',
  invalid: 'Enter a name, valid email, and a password with at least 8 characters.',
  mismatch: 'Password and confirm password must match.',
  schema: 'The users table is missing the required authentication columns.',
}

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: keyof typeof errorMessages; redirect?: string }>
}) {
  const { error, redirect } = await searchParams
  const redirectTo = getSafeRedirect(redirect)
  const errorMessage = error ? errorMessages[error] : null

  return (
    <main className="bg-[#fff8ef] text-[#27211f]">
      <section className="container grid min-h-[calc(100vh-96px)] items-center gap-10 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#bd7b20]">
            Attica Gold Company
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-tight text-neutral-950 md:text-6xl">
            Create your user account
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-neutral-600">
            Register with your name, email address, and password to continue with Attica Gold
            Company.
          </p>
        </div>

        <section className="mx-auto w-full max-w-md rounded-lg border border-[#f0d7b8] bg-white p-7 shadow-[0_18px_45px_rgba(98,49,10,0.08)] sm:p-9">
          <h2 className="text-2xl font-bold text-neutral-950">Register</h2>
          <p className="mt-2 text-sm text-neutral-500">Enter your details below.</p>

          {errorMessage ? (
            <div className="mt-5 rounded-md border border-[#ffc0c0] bg-[#fff0f0] px-4 py-3 text-sm font-semibold text-[#a80e15]">
              {errorMessage}
            </div>
          ) : null}

          <form action="/api/user-register" className="mt-6 grid gap-4" method="post">
            {redirectTo ? <input name="redirect" type="hidden" value={redirectTo} /> : null}
            <label className="grid gap-2 text-sm font-semibold text-neutral-700">
              Name
              <span className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  className="h-12 w-full rounded-md border border-neutral-300 pl-10 pr-4 text-sm outline-none transition focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15"
                  name="name"
                  placeholder="Enter your name"
                  required
                  type="text"
                />
              </span>
            </label>

            <label className="grid gap-2 text-sm font-semibold text-neutral-700">
              Email address
              <span className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  className="h-12 w-full rounded-md border border-neutral-300 pl-10 pr-4 text-sm outline-none transition focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15"
                  name="email"
                  placeholder="Enter your email"
                  required
                  type="email"
                />
              </span>
            </label>

            <label className="grid gap-2 text-sm font-semibold text-neutral-700">
              Password
              <span className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  className="h-12 w-full rounded-md border border-neutral-300 pl-10 pr-4 text-sm outline-none transition focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15"
                  minLength={8}
                  name="password"
                  placeholder="Enter your password"
                  required
                  type="password"
                />
              </span>
            </label>

            <label className="grid gap-2 text-sm font-semibold text-neutral-700">
              Confirm password
              <span className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  className="h-12 w-full rounded-md border border-neutral-300 pl-10 pr-4 text-sm outline-none transition focus:border-[#a80e15] focus:ring-2 focus:ring-[#a80e15]/15"
                  minLength={8}
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  required
                  type="password"
                />
              </span>
            </label>

            <button
              className="mt-2 h-12 rounded-md bg-[#a80e15] px-5 text-sm font-bold text-white transition hover:bg-[#870b11]"
              type="submit"
            >
              Register
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-neutral-200" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-neutral-400">
              or
            </span>
            <span className="h-px flex-1 bg-neutral-200" />
          </div>

          <Link
            className="flex h-12 items-center justify-center gap-3 rounded-md border border-neutral-300 bg-white px-5 text-sm font-bold text-neutral-800 transition hover:border-[#a80e15] hover:text-[#a80e15]"
            href={
              redirectTo
                ? `/api/auth/google/start?mode=signup&redirect=${encodeURIComponent(redirectTo)}`
                : '/api/auth/google/start?mode=signup'
            }
          >
            <GoogleLogo />
            Sign up with Google
          </Link>

          <p className="mt-6 text-center text-sm text-neutral-600">
            Already have an account?{' '}
            <Link
              className="font-bold text-[#a80e15] hover:text-[#870b11]"
              href={redirectTo ? `/login?redirect=${encodeURIComponent(redirectTo)}` : '/login'}
            >
              Login
            </Link>
          </p>
        </section>
      </section>
    </main>
  )
}

function getSafeRedirect(value?: string) {
  if (!value || !isSafeRelativePath(value)) return ''
  return value
}
