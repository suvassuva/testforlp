import { createElement, type ReactNode } from 'react'

export type ToastSeverity = 'error' | 'info' | 'success'

export type ToastMessage = {
  content?: ReactNode
  detail?: string
  life?: number
  severity: ToastSeverity
  summary?: string
}

type ToastListener = (message: ToastMessage) => void

const listeners = new Set<ToastListener>()
const pendingMessages: ToastMessage[] = []

let onFirstToast: (() => void) | null = null

export function setOnFirstToast(callback: () => void) {
  onFirstToast = callback
}

export function subscribeToAppToasts(listener: ToastListener) {
  listeners.add(listener)
  for (const message of pendingMessages.splice(0)) listener(message)
  return () => {
    listeners.delete(listener)
  }
}

export function showSuccessToast({
  description,
  linkLabel,
  linkUrl,
  title = 'Success',
}: {
  description: string
  linkLabel?: string
  linkUrl?: string
  title?: string
}) {
  if (linkUrl) {
    showToast({
      content: createElement(
        'div',
        { className: 'flex flex-col gap-1 p-3' },
        createElement('span', { className: 'font-semibold text-sm' }, title),
        createElement('span', { className: 'text-sm' }, description),
        createElement(
          'a',
          {
            className: 'text-sm font-semibold underline underline-offset-2',
            href: linkUrl,
            rel: 'noreferrer',
            target: '_blank',
          },
          linkLabel || 'Go to post',
        ),
      ),
      life: 8000,
      severity: 'success',
    })
    return
  }

  showToast({ detail: description, severity: 'success', summary: title })
}

export function showErrorToast({
  description,
  title = 'Error',
}: {
  description: string
  title?: string
}) {
  showToast({ detail: description, severity: 'error', summary: title })
}

function showToast(message: ToastMessage) {
  const fullMessage = { life: 3500, ...message }
  if (onFirstToast) {
    const callback = onFirstToast
    onFirstToast = null
    callback()
  }
  if (!listeners.size) {
    pendingMessages.push(fullMessage)
    return
  }
  listeners.forEach((listener) => listener(fullMessage))
}
