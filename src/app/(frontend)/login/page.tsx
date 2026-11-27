import { isSafeRelativePath } from '@/utilities/redirectToPath'
import type { Metadata } from 'next'
import Link from 'next/link'

import { LockKeyhole, Mail } from 'lucide-react'

import { GoogleLogo } from '@/components/GoogleLogo'
import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'

export const metadata: Metadata = {
  title: 'Login | Attica Gold Company',
  description: 'Login to your Attica Gold Company account.',
  robots: NOINDEX_FOLLOW_ROBOTS,
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    error?: string
    password?: string
    redirect?: string
    registered?: string
  }>
}) {
  const { password, redirect, registered } = await searchParams
  const redirectTo = getSafeRedirect(redirect)

  return (
    <main className="bg-[#fff8ef] text-[#27211f]">
      <section className="container grid min-h-[calc(100vh-96px)] items-center gap-10 py-14 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#bd7b20]">
            Attica Gold Company
          </p>
          <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-tight text-neutral-950 md:text-6xl">
            Login to your account
          </h1>
          <p className="mt-5 max-w-xl text-base leading-8 text-neutral-600">
            Access your Attica account with your registered email address and password.
          </p>
        </div>

        <section className="mx-auto w-full max-w-md rounded-lg border border-[#f0d7b8] bg-white p-7 shadow-[0_18px_45px_rgba(98,49,10,0.08)] sm:p-9">
          <h2 className="text-2xl font-bold text-neutral-950">Login</h2>
          <p className="mt-2 text-sm text-neutral-500">Enter your details below.</p>

          {registered === 'success' ? (
            <ToastMessageOnLoad description="Registration successful. Login to continue." />
          ) : null}
          {password === 'changed' ? (
            <ToastMessageOnLoad description="Password changed successfully. Login with your new password." />
          ) : null}

          <form action="/api/user-login" className="mt-6 grid gap-4" method="post">
            {redirectTo ? <input name="redirect" type="hidden" value={redirectTo} /> : null}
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
                  name="password"
                  placeholder="Enter your password"
                  required
                  type="password"
                />
              </span>
            </label>

            <button
              className="mt-2 h-12 rounded-md bg-[#a80e15] px-5 text-sm font-bold text-white transition hover:bg-[#870b11]"
              type="submit"
            >
              Login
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
                ? `/api/auth/google/start?mode=login&redirect=${encodeURIComponent(redirectTo)}`
                : '/api/auth/google/start?mode=login'
            }
          >
            <GoogleLogo />
            Sign in with Google
          </Link>

          <p className="mt-6 text-center text-sm text-neutral-600">
            Don&apos;t have an account?{' '}
            <Link
              className="font-bold text-[#a80e15] hover:text-[#870b11]"
              href={
                redirectTo ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register'
              }
            >
              Register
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
