'use client'

import { useState } from 'react'

const fieldClassName =
  'h-11 w-full rounded border border-neutral-300 px-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#b40000] focus:ring-2 focus:ring-[#b40000]/15'

export function ContactUsFields({
  defaultName,
  defaultPhone,
}: {
  defaultName?: string | null
  defaultPhone?: string | null
}) {
  const [invalidName, setInvalidName] = useState(false)
  const [invalidPhone, setInvalidPhone] = useState(false)
  const [invalidWeight, setInvalidWeight] = useState(false)

  return (
    <>
      <input
        aria-invalid={invalidName || undefined}
        autoComplete="name"
        className={validationClassName(invalidName)}
        defaultValue={defaultName || ''}
        maxLength={100}
        minLength={2}
        name="name"
        onInput={(event) => {
          const input = event.currentTarget
          const sanitized = input.value.replace(/\d/g, '')
          setInvalidName(input.value !== sanitized)
          input.value = sanitized
        }}
        placeholder="Full Name"
        required
        type="text"
      />

      <label className="flex h-11 overflow-hidden rounded border border-neutral-300 bg-white transition focus-within:border-[#b40000] focus-within:ring-2 focus-within:ring-[#b40000]/15 has-[input[aria-invalid=true]]:border-red-500 has-[input[aria-invalid=true]]:ring-red-500/20">
        <span className="flex items-center border-r border-neutral-200 bg-neutral-50 px-4 text-sm font-semibold text-neutral-700">
          +91
        </span>
        <input name="countryCode" type="hidden" value="+91" />
        <input
          aria-invalid={invalidPhone || undefined}
          autoComplete="tel-national"
          className="min-w-0 flex-1 px-4 text-sm text-neutral-900 outline-none placeholder:text-neutral-400"
          defaultValue={normalizeIndianPhone(defaultPhone)}
          inputMode="numeric"
          maxLength={10}
          name="contact"
          onInput={(event) => {
            const input = event.currentTarget
            const sanitized = input.value.replace(/\D/g, '').slice(0, 10)
            setInvalidPhone(input.value !== sanitized)
            input.value = sanitized
          }}
          pattern="[0-9]{10}"
          placeholder="10-digit phone number"
          required
          title="Enter a 10-digit phone number"
          type="text"
        />
      </label>

      <input
        aria-invalid={invalidWeight || undefined}
        className={validationClassName(invalidWeight)}
        inputMode="decimal"
        maxLength={10}
        name="weight"
        onInput={(event) => {
          const input = event.currentTarget
          const numericCharacters = input.value.replace(/[^\d.]/g, '')
          const [wholeNumber, ...decimalParts] = numericCharacters.split('.')
          let sanitized = decimalParts.length
            ? `${wholeNumber}.${decimalParts.join('')}`
            : wholeNumber

          if (sanitized.startsWith('.')) sanitized = `0${sanitized}`
          sanitized = sanitized.slice(0, 10)
          setInvalidWeight(input.value !== sanitized)
          input.value = sanitized
        }}
        pattern="[0-9]+([.][0-9]+)?"
        placeholder="Enter Gold Weight"
        required
        title="Enter the gold weight as a number, for example 10.6"
        type="text"
      />
    </>
  )
}

function validationClassName(invalid: boolean) {
  return `${fieldClassName} ${
    invalid
      ? 'border-red-500 ring-2 ring-red-500/20 focus:border-red-500 focus:ring-red-500/20'
      : ''
  }`
}

function normalizeIndianPhone(phone?: string | null) {
  const digits = (phone || '').replace(/\D/g, '')
  const nationalNumber = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits
  return /^\d{10}$/.test(nationalNumber) ? nationalNumber : ''
}
