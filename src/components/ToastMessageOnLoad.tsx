'use client'

import { useEffect, useRef } from 'react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'

export function ToastMessageOnLoad({
  description,
  title = 'Success',
  type = 'success',
}: {
  description: string
  title?: string
  type?: 'error' | 'success'
}) {
  const shown = useRef(false)

  useEffect(() => {
    if (shown.current) return
    shown.current = true
    if (type === 'error') {
      showErrorToast({ description, title })
      return
    }

    showSuccessToast({ description, title })
  }, [description, title, type])

  return null
}
