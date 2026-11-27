'use client'

import Script from 'next/script'
import { useEffect, useRef } from 'react'

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const TOKEN_FIELD = 'cf-turnstile-response'
// How long a submit waits for Turnstile to finish before posting anyway.
export const TURNSTILE_SUBMIT_WAIT_MS = 10_000
const POLL_MS = 200

function getToken(form: HTMLFormElement) {
  const field = form.querySelector<HTMLInputElement>(`input[name="${TOKEN_FIELD}"]`)
  return field?.value?.trim() || ''
}

/**
 * Turnstile needs a few seconds after page load to produce its token. A
 * visitor who submits before then would post an empty token and, once
 * TURNSTILE_ENFORCE_ALL_FORMS is on, lose the enquiry. Hold the submit until
 * the token exists (up to TURNSTILE_SUBMIT_WAIT_MS), then post the form.
 */
export function guardFormUntilToken(
  form: HTMLFormElement,
  waitMs: number = TURNSTILE_SUBMIT_WAIT_MS,
) {
  let waiting = false

  const onSubmit = (event: SubmitEvent) => {
    if (getToken(form) || waiting) {
      if (waiting) event.preventDefault()
      return
    }

    event.preventDefault()
    waiting = true
    const submitter = event.submitter as HTMLButtonElement | HTMLInputElement | null
    if (submitter) submitter.disabled = true
    const started = Date.now()

    const timer = window.setInterval(() => {
      if (!getToken(form) && Date.now() - started < waitMs) return
      window.clearInterval(timer)
      waiting = false
      if (submitter) submitter.disabled = false
      // Native submit skips validation and this listener, which is what we want
      // here: the browser already validated the fields before this event fired.
      HTMLFormElement.prototype.submit.call(form)
    }, POLL_MS)
  }

  form.addEventListener('submit', onSubmit)
  return () => form.removeEventListener('submit', onSubmit)
}

// Cloudflare Turnstile in "interaction-only" mode: most visitors never see it,
// and it only shows a checkbox when Cloudflare thinks the visitor may be a bot.
// It adds a cf-turnstile-response field to the surrounding form.
export function InvisibleTurnstile() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!turnstileSiteKey || !form) return
    return guardFormUntilToken(form)
  }, [])

  if (!turnstileSiteKey) return null

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      <div
        className="cf-turnstile"
        data-appearance="interaction-only"
        data-language="auto"
        data-sitekey={turnstileSiteKey}
        data-size="flexible"
        data-theme="light"
        ref={ref}
      />
    </>
  )
}
