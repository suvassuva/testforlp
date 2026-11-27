'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState, type InputHTMLAttributes } from 'react'

import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { SubmitOnceButton } from '@/components/SubmitOnceButton'
import type { UserFormProfile } from '@/lib/userFormProfile'
import { InvisibleTurnstile } from '@/components/InvisibleTurnstile'

const states = ['Karnataka', 'Tamilnadu', 'Telangana', 'Andhra Pradesh', 'Pondicherry']

type Variant = 'blog' | 'branch' | 'compact' | 'dark' | 'hero' | 'light'

type QueryValues = {
  adgroupid: string
  gclid: string
  keyword: string
  status: string
  utmCampaign: string
  utmSource: string
}

const emptyQueryValues: QueryValues = {
  adgroupid: '',
  gclid: '',
  keyword: '',
  status: '',
  utmCampaign: '',
  utmSource: '',
}

type Props = {
  area?: string
  branchId?: string
  branchName?: string
  buttonLabel?: string
  city?: string
  fieldsId?: string
  formName: string
  goldType?: 'Physical Gold' | 'Release Gold'
  lockedState?: string
  postId?: number | string | null
  privacyText?: string
  redirectTo: string
  showCity?: boolean
  showGoldType?: boolean
  tracking?: Partial<Omit<QueryValues, 'status'>>
  userProfile?: UserFormProfile | null
  variant?: Variant
}

const styles: Record<
  Variant,
  { button: string; fields: string; form: string; input: string; label: string }
> = {
  branch: {
    button:
      'mt-1 h-12 rounded-md bg-[#e5ad42] px-5 text-sm font-bold text-[#351707] transition hover:bg-[#f0bd51]',
    fields: 'grid gap-3',
    form: 'grid gap-3',
    input: 'h-11',
    label: 'sr-only',
  },
  hero: {
    button:
      'mt-1 inline-flex min-h-11 items-center justify-center rounded-md bg-[#b71920] px-5 text-sm font-bold text-white transition hover:bg-[#941014] md:min-h-12',
    fields: 'grid grid-cols-1 gap-2 md:gap-3',
    form: 'mt-3 grid grid-cols-1 gap-2 md:mt-5 md:gap-3',
    input: 'h-10 md:h-11',
    label: 'mb-1 block text-[11px] font-semibold text-neutral-700 md:mb-1.5 md:text-xs',
  },
  light: {
    button:
      'h-11 rounded-md bg-[#8f0d13] text-sm font-bold text-white transition hover:bg-[#720a0f]',
    fields: 'grid gap-3',
    form: 'grid gap-3',
    input: 'h-10',
    label: 'sr-only',
  },
  dark: {
    button:
      'h-11 rounded-md bg-[#e5ad42] text-sm font-bold text-[#351707] transition hover:bg-[#f0bd51]',
    fields: 'grid gap-3',
    form: 'grid gap-3 bg-[#8f0d13] p-6 sm:p-8',
    input: 'h-11',
    label: 'sr-only',
  },
  compact: {
    button:
      'h-10 rounded bg-[#ffcc00] text-xs font-extrabold text-black transition hover:bg-[#f2bb00]',
    fields: 'grid gap-3',
    form: 'grid gap-3',
    input: 'h-9 text-xs',
    label: 'sr-only',
  },
  blog: {
    button:
      'mt-1 h-12 rounded-md bg-[#c90000] text-sm font-extrabold text-white transition hover:bg-[#a90000] focus:outline-none focus:ring-2 focus:ring-[#b71920]/30 focus:ring-offset-2',
    fields: 'grid scroll-mt-28 gap-3',
    form: 'mt-6 grid gap-3',
    input: 'h-12',
    label: 'sr-only',
  },
}

export function ValuationLeadForm({
  area = '',
  branchId = '',
  branchName = '',
  buttonLabel = 'Submit request',
  city = '',
  fieldsId,
  formName,
  goldType = 'Physical Gold',
  lockedState = '',
  postId,
  privacyText,
  redirectTo,
  showCity = false,
  showGoldType = false,
  tracking,
  userProfile,
  variant = 'light',
}: Props) {
  const pathname = usePathname()
  const [queryValues, setQueryValues] = useState(() => ({
    ...emptyQueryValues,
    ...tracking,
  }))
  const style = styles[variant]
  const resolvedRedirectTo = redirectTo.startsWith('#') ? `${pathname}${redirectTo}` : redirectTo

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    setQueryValues({
      adgroupid: searchParams.get('adgroupid') || tracking?.adgroupid || '',
      gclid: searchParams.get('gclid') || tracking?.gclid || '',
      keyword:
        searchParams.get('keyword') || searchParams.get('utm_term') || tracking?.keyword || '',
      status: searchParams.get('contact') || '',
      utmCampaign: searchParams.get('utm_campaign') || tracking?.utmCampaign || '',
      utmSource: searchParams.get('utm_source') || tracking?.utmSource || '',
    })
  }, [
    tracking?.adgroupid,
    tracking?.gclid,
    tracking?.keyword,
    tracking?.utmCampaign,
    tracking?.utmSource,
  ])

  return (
    <form action="/api/contacts" className={style.form} method="post">
      <input name="form" type="hidden" value={formName} />
      <input name="branchId" type="hidden" value={branchId} />
      <input name="branchName" type="hidden" value={branchName} />
      {!showCity ? <input name="city" type="hidden" value={city} /> : null}
      <input name="area" type="hidden" value={area} />
      {!showGoldType ? <input name="goldType" type="hidden" value={goldType} /> : null}
      <input name="postId" type="hidden" value={postId ? String(postId) : ''} />
      <input name="redirectTo" type="hidden" value={resolvedRedirectTo} />
      <input name="gclid" type="hidden" value={queryValues.gclid} />
      <input name="utm_source" type="hidden" value={queryValues.utmSource} />
      <input name="utm_campaign" type="hidden" value={queryValues.utmCampaign} />
      <input name="keyword" type="hidden" value={queryValues.keyword} />
      <input name="adgroupid" type="hidden" value={queryValues.adgroupid} />

      {queryValues.status === 'success' ? (
        <ToastMessageOnLoad description="Thank you. Your valuation request has been submitted." />
      ) : null}
      {queryValues.status === 'captcha' ? (
        <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold leading-5 text-amber-900">
          We couldn&apos;t confirm you&apos;re not a bot. Please wait a moment and submit again.
        </p>
      ) : null}
      {queryValues.status === 'invalid' ? (
        <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold leading-5 text-amber-900">
          Please complete all required fields with valid details.
        </p>
      ) : null}

      <div className={style.fields} id={fieldsId}>
        <SanitizedField
          autoComplete="name"
          defaultValue={userProfile?.name}
          inputClassName={style.input}
          label="Full name"
          labelClassName={style.label}
          maxLength={100}
          minLength={2}
          mode="text"
          name="name"
          placeholder="Full Name"
        />
        <SanitizedField
          autoComplete="tel-national"
          defaultValue={normalizeIndianPhone(userProfile?.phone)}
          inputClassName={style.input}
          label="Phone number"
          labelClassName={style.label}
          maxLength={10}
          mode="integer"
          name="contact"
          pattern="[0-9]{10}"
          placeholder="10-digit phone number"
        />
        <SanitizedField
          inputClassName={style.input}
          label="Approximate gold weight"
          labelClassName={style.label}
          maxLength={10}
          mode="decimal"
          name="weight"
          pattern="[0-9]+([.][0-9]+)?"
          placeholder="Weight in grams"
        />
        {showGoldType ? (
          <label>
            <span className={style.label}>Gold type</span>
            <select
              className={`${baseFieldClassName} ${style.input} border-yellow-400 focus:border-yellow-500 focus:ring-yellow-400/25`}
              defaultValue=""
              name="goldType"
              required
            >
              <option disabled value="">
                Select gold type
              </option>
              <option value="Physical Gold">Physical gold</option>
              <option value="Release Gold">Release pledged gold</option>
            </select>
          </label>
        ) : null}
        {lockedState ? (
          <input name="state" type="hidden" value={lockedState} />
        ) : (
          <label>
            <span className={style.label}>State</span>
            <select
              className={`${baseFieldClassName} ${style.input} border-yellow-400 focus:border-yellow-500 focus:ring-yellow-400/25`}
              defaultValue=""
              name="state"
              required
            >
              <option disabled value="">
                Select State
              </option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </label>
        )}
        {showCity ? (
          <SanitizedField
            inputClassName={style.input}
            label="City"
            labelClassName={style.label}
            maxLength={100}
            mode="text"
            name="city"
            placeholder="City"
          />
        ) : null}
      </div>

      <SubmitOnceButton className={style.button}>{buttonLabel}</SubmitOnceButton>
      {privacyText ? (
        <p className="text-center text-[10px] leading-4 text-neutral-500">{privacyText}</p>
      ) : null}
      <InvisibleTurnstile />
    </form>
  )
}

type SanitizedFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'inputMode' | 'onInput' | 'required' | 'type'
> & {
  inputClassName: string
  label: string
  labelClassName: string
  mode: 'decimal' | 'integer' | 'text'
}

const baseFieldClassName =
  'w-full rounded-md border bg-white px-3.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:ring-2'

function SanitizedField({
  inputClassName,
  label,
  labelClassName,
  maxLength,
  mode,
  ...inputProps
}: SanitizedFieldProps) {
  const [hasInvalidCharacters, setHasInvalidCharacters] = useState(false)

  return (
    <label>
      <span className={labelClassName}>{label}</span>
      <input
        {...inputProps}
        aria-invalid={hasInvalidCharacters || undefined}
        className={`${baseFieldClassName} ${inputClassName} ${
          hasInvalidCharacters
            ? 'border-red-500 ring-2 ring-red-500/20 focus:border-red-500 focus:ring-red-500/20'
            : 'border-yellow-400 focus:border-yellow-500 focus:ring-yellow-400/25'
        }`}
        inputMode={mode === 'decimal' ? 'decimal' : mode === 'integer' ? 'numeric' : 'text'}
        maxLength={maxLength}
        onInput={(event) => {
          const input = event.currentTarget
          const enteredValue = input.value
          let sanitizedValue = enteredValue

          if (mode === 'text') sanitizedValue = enteredValue.replace(/\d/g, '')
          if (mode === 'integer') sanitizedValue = enteredValue.replace(/\D/g, '')
          if (mode === 'decimal') {
            const numericCharacters = enteredValue.replace(/[^\d.]/g, '')
            const [wholeNumber, ...decimalParts] = numericCharacters.split('.')
            sanitizedValue = decimalParts.length
              ? `${wholeNumber}.${decimalParts.join('')}`
              : wholeNumber
            if (sanitizedValue.startsWith('.')) sanitizedValue = `0${sanitizedValue}`
          }

          setHasInvalidCharacters(enteredValue !== sanitizedValue)
          input.value =
            typeof maxLength === 'number' ? sanitizedValue.slice(0, maxLength) : sanitizedValue
        }}
        required
        type="text"
      />
    </label>
  )
}

function normalizeIndianPhone(phone?: string) {
  const digits = (phone || '').replace(/\D/g, '')
  const nationalNumber = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  return /^\d{10}$/.test(nationalNumber) ? nationalNumber : ''
}
