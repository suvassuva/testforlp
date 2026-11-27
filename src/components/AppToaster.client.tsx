'use client'

import { useEffect } from 'react'
import type { ReactElement } from 'react'
import { toast, Toaster } from 'sonner'

import { subscribeToAppToasts, type ToastMessage } from '@/lib/appToast'

function fireToast(message: ToastMessage) {
  const options = { duration: message.life, description: message.detail }

  if (message.content) {
    const content = message.content
    toast.custom(() => content as ReactElement, { duration: message.life })
    return
  }

  if (message.severity === 'success') {
    toast.success(message.summary, options)
    return
  }

  if (message.severity === 'error') {
    toast.error(message.summary, options)
    return
  }

  toast(message.summary, options)
}

export function AppToaster() {
  useEffect(() => subscribeToAppToasts(fireToast), [])

  return (
    <Toaster
      closeButton
      position="top-right"
      richColors
      toastOptions={{
        classNames: {
          toast: 'sm:max-w-sm',
        },
      }}
    />
  )
}
