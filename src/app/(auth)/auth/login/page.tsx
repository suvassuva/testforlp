import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

export const metadata: Metadata = {
  title: 'Login | Attica Gold Company',
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (session) {
    redirect('/dashboard/index')
  }

  await searchParams

  return (
    <main className="min-h-screen bg-[#d9ece9] px-4 py-8 text-[#415066] sm:px-6 lg:px-10">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-[1680px] items-center gap-10 lg:grid-cols-[minmax(420px,560px)_1fr] lg:gap-20 xl:gap-28">
        <section className="mx-auto w-full max-w-[526px] rounded-md bg-white px-9 py-10 shadow-[0_12px_34px_rgba(28,73,70,0.08)] sm:px-10 md:px-12 lg:ml-20">
          <div className="mb-8 flex justify-center">
            <Link className="inline-flex items-center gap-3" href="/">
              <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#d8ebe8] bg-[#2f897a] shadow-sm">
                <span className="h-3.5 w-3.5 rounded-[3px] border-[3px] border-white" />
              </span>
              <span className="text-2xl font-bold tracking-normal text-[#252837]">Attica</span>
            </Link>
          </div>

          <div className="mb-8 text-center">
            <h1 className="text-xl font-medium text-[#40516a]">Welcome back</h1>
            <p className="mt-3 text-sm text-[#40516a]">Login with your email and password.</p>
          </div>

          <form action="/api/admin-login" className="space-y-5" method="post">
            <div>
              <label className="mb-2 block text-sm text-[#40516a]" htmlFor="emailaddress">
                Email address
              </label>
              <input
                className="h-10 w-full rounded border border-[#ccd5df] px-3 text-sm text-[#293445] outline-none transition placeholder:text-[#9aa8b8] focus:border-[#2f897a] focus:ring-2 focus:ring-[#2f897a]/15"
                id="emailaddress"
                name="email"
                placeholder="Enter your email"
                required
                type="email"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-[#40516a]" htmlFor="password">
                Password
              </label>
              <input
                className="h-10 w-full rounded border border-[#ccd5df] px-3 text-sm text-[#293445] outline-none transition placeholder:text-[#9aa8b8] focus:border-[#2f897a] focus:ring-2 focus:ring-[#2f897a]/15"
                id="password"
                name="password"
                placeholder="Enter your password"
                required
                type="password"
              />
            </div>

            <button
              className="h-10 w-full rounded bg-[#2d8979] text-sm font-medium text-white transition hover:bg-[#247467] focus:outline-none focus:ring-2 focus:ring-[#2d8979]/25"
              type="submit"
            >
              Log In
            </button>
          </form>

        </section>

        <section className="hidden min-h-[620px] items-end justify-center lg:flex">
          <Image
            alt="Abstract login illustration"
            className="h-auto w-full max-w-[780px] object-contain"
            height={700}
            priority
            src="/images/auth/auth-images.svg"
            width={900}
          />
        </section>
      </div>
    </main>
  )
}
