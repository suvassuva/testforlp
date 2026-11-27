'use client'

import Link from 'next/link'
import Script from 'next/script'

const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

export function FormCaptchaConsent() {
  return (
    <div className="grid gap-3">
      {turnstileSiteKey ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js"
            strategy="afterInteractive"
          />
          <div className="w-full overflow-x-auto py-1">
            <div
              className="cf-turnstile w-full"
              data-appearance="always"
              data-language="auto"
              data-sitekey={turnstileSiteKey}
              data-size="flexible"
              data-theme="light"
            />
          </div>
        </>
      ) : (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-800">
          Human verification is temporarily unavailable. Please try again later.
        </p>
      )}

      <label className="flex items-start gap-2 text-xs leading-5 text-neutral-600">
        <input
          className="mt-1 h-4 w-4 shrink-0 accent-[#b40000]"
          name="privacyConsent"
          required
          type="checkbox"
        />
        <span>
          By submitting the form, I agree to the{' '}
          <Link className="font-bold text-[#b40000] hover:underline" href="/privacy-policy">
            Privacy Policy
          </Link>{' '}
          and Website{' '}
          <Link className="font-bold text-[#b40000] hover:underline" href="/terms-and-conditions">
            Terms of Use
          </Link>
          .
        </span>
      </label>
    </div>
  )
}
