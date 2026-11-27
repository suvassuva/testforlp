'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef } from 'react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'

const successMessages = {
  login: 'Logged in successfully.',
  logout: 'Logged out successfully.',
} as const

const successCodeMessages = {
  branch_created: 'Branch added successfully.',
  gold_category_created: 'Gold category added successfully.',
  product_created: 'Product stored successfully.',
} as const

const errorMessages = {
  google: 'Google sign-in failed. Please try again.',
  google_config: 'Google sign-in is not configured.',
  google_not_registered: 'No account found for this Google email. Sign up first.',
  invalid: 'Invalid email or password.',
} as const

export function UrlSuccessToasts() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const shownKeys = useRef(new Set<string>())

  useEffect(() => {
    for (const [param, message] of Object.entries(successMessages)) {
      if (searchParams.get(param) !== 'success') continue

      const key = `${pathname}?${param}=success`
      if (shownKeys.current.has(key)) continue

      shownKeys.current.add(key)
      showSuccessToast({ title: 'Success', description: message })
    }

    for (const [value, message] of Object.entries(successCodeMessages)) {
      if (searchParams.get('success') !== value) continue

      const key = `${pathname}?success=${value}`
      if (shownKeys.current.has(key)) continue

      shownKeys.current.add(key)
      showSuccessToast({ title: 'Success', description: message })
    }

    for (const [value, message] of Object.entries(errorMessages)) {
      if (searchParams.get('error') !== value) continue

      const key = `${pathname}?error=${value}`
      if (shownKeys.current.has(key)) continue

      shownKeys.current.add(key)
      showErrorToast({ title: 'Error', description: message })
    }
  }, [pathname, searchParams])

  return null
}
