'use client'

import { Menu } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { AdminSidebar } from './AdminSidebar'
import type { AdminRole } from '@/lib/adminPermissions'

export function MobileAdminSidebar({
  permissions,
  role,
}: {
  permissions?: readonly string[] | null
  role?: AdminRole | null
}) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setIsOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  return (
    <>
      <button
        aria-controls="mobile-admin-sidebar"
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#40516a] transition hover:bg-[#f2f5f8] focus:outline-none focus:ring-2 focus:ring-[#2f897a]/30 lg:hidden"
        onClick={() => setIsOpen((current) => !current)}
        type="button"
      >
        <Menu className="h-6 w-6" strokeWidth={1.8} />
      </button>

      {isOpen ? (
        <div className="fixed inset-x-0 bottom-0 top-[70px] z-10 lg:hidden">
          <button
            aria-label="Close navigation menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setIsOpen(false)}
            type="button"
          />
          <aside
            aria-label="Admin navigation"
            className="absolute inset-y-0 left-0 flex w-[min(82vw,300px)] flex-col bg-white shadow-xl"
            id="mobile-admin-sidebar"
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              <AdminSidebar permissions={permissions} role={role} />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  )
}
