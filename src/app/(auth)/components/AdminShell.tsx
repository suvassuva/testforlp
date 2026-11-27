import type React from 'react'
import { Bell, ChevronDown, Expand, KeyRound, LogOut, UserRound, Search } from 'lucide-react'
import { cookies } from 'next/headers'
import Link from 'next/link'

import { ADMIN_SESSION_COOKIE, getAdminProfile, parseAdminSessionCookie } from '@/lib/adminAuth'
import { AdminSidebar } from './AdminSidebar'
import { MobileAdminSidebar } from './MobileAdminSidebar'

export async function AdminShell({
  children,
  title = 'Branches',
}: {
  children: React.ReactNode
  title?: string
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
  const profile = session ? await getAdminProfile(session.id) : null
  const displayEmail = profile?.email || session?.email || 'admin@atticagoldcompany.com'
  const displayName = profile?.name || session?.name || displayEmail
  const displayImage = profile?.image || ''
  const initials = getInitials(displayName, displayEmail)

  return (
    <main className="min-h-screen bg-[#f5f6f8] text-[#40516a]">
      <aside className="fixed inset-y-0 left-0 hidden w-[266px] overflow-y-auto border-r border-[#eef1f4] bg-white lg:block">
        <div className="flex h-[70px] items-center px-9">
          <Link className="flex items-center gap-2" href="/dashboard/index">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#2f897a]">
              <span className="h-3 w-3 rounded-[3px] border-[3px] border-white" />
            </span>
            <span className="text-2xl font-bold text-[#252837]">Attica</span>
          </Link>
        </div>

        <AdminSidebar permissions={session?.permissions} role={session?.role} />
      </aside>

      <section className="lg:pl-[266px]">
        <header className="sticky top-0 z-20 flex h-[70px] items-center border-b border-[#edf0f2] bg-white px-6 shadow-sm">
          <div className="flex items-center gap-4">
            <MobileAdminSidebar permissions={session?.permissions} role={session?.role} />
            <span className="min-w-0 truncate text-base text-[#40516a]">
              Good Morning, {displayEmail}
            </span>
          </div>
          <div className="ml-auto hidden items-center gap-5 md:flex">
            <label className="flex h-10 w-56 items-center gap-2 rounded-md bg-[#f2f5f8] px-3 text-sm text-[#9aa8b8]">
              <Search className="h-4 w-4" />
              <input className="w-full bg-transparent outline-none" placeholder="Search..." />
            </label>
            <Expand className="h-5 w-5 text-[#40516a]" />
            <div className="relative">
              <Bell className="h-5 w-5 text-[#40516a]" />
              <span className="absolute -right-2 -top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#ef3f5f] px-1 text-[10px] font-bold text-white">
                9
              </span>
            </div>
            <div className="group relative">
              <button className="flex items-center gap-2 py-4" type="button">
                {displayImage ? (
                  // eslint-disable-next-line @next/next/no-img-element -- Admin images are stored as public paths.
                  <img
                    alt={`${displayName} profile`}
                    className="h-8 w-8 rounded-full border border-[#d8ebe8] object-cover"
                    src={displayImage}
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2f897a] text-xs font-semibold uppercase text-white">
                    {initials}
                  </div>
                )}
                <span className="max-w-[220px] truncate text-sm">{displayEmail}</span>
                <ChevronDown className="h-4 w-4" />
              </button>
              <div className="invisible absolute right-0 top-full w-56 translate-y-2 rounded-md border border-[#edf0f2] bg-white py-2 opacity-0 shadow-[0_14px_35px_rgba(35,45,66,0.12)] transition group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                <div className="border-b border-[#edf0f2] px-4 py-3">
                  <p className="truncate text-sm font-semibold text-[#252837]">{displayName}</p>
                  <p className="mt-1 truncate text-xs text-[#728196]">{displayEmail}</p>
                </div>
                <Link
                  className="flex items-center gap-2 px-4 py-2 text-sm text-[#40516a] transition hover:bg-[#f5f6f8] hover:text-[#2f897a]"
                  href="/admin/profile"
                >
                  <UserRound className="h-4 w-4" />
                  Profile
                </Link>
                <Link
                  className="flex items-center gap-2 px-4 py-2 text-sm text-[#40516a] transition hover:bg-[#f5f6f8] hover:text-[#2f897a]"
                  href="/admin/change-password"
                >
                  <KeyRound className="h-4 w-4" />
                  Change Password
                </Link>
                <form action="/api/admin-logout" method="post">
                  <button
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-[#c1121f] transition hover:bg-[#fff2f3]"
                    type="submit"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </form>
              </div>
            </div>
          </div>
        </header>

        <div className="p-6">
          {title ? <h1 className="mb-5 text-lg font-bold text-[#40516a]">{title}</h1> : null}
          {children}
        </div>
      </section>
    </main>
  )
}

function getInitials(name: string, email: string) {
  const source = name && !name.includes('@') ? name : email.split('@')[0] || 'A'
  const parts = source
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .split(' ')
    .filter(Boolean)

  return (parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : source.slice(0, 2)).toUpperCase()
}
