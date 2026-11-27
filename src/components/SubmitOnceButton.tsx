'use client'

import { useEffect, useRef, useState } from 'react'

type SubmitOnceButtonProps = {
  children: string
  className: string
  loadingLabel?: string
}

export function SubmitOnceButton({
  children,
  className,
  loadingLabel = 'Submitting...',
}: SubmitOnceButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const submittedRef = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionId, setSubmissionId] = useState('')

  useEffect(() => {
    setSubmissionId(createSubmissionId())
  }, [])

  useEffect(() => {
    const form = buttonRef.current?.form

    if (!form) {
      return
    }

    const handleSubmit = (event: SubmitEvent) => {
      if (submittedRef.current) {
        event.preventDefault()
        return
      }

      submittedRef.current = true
      setIsSubmitting(true)
    }

    form.addEventListener('submit', handleSubmit)

    return () => {
      form.removeEventListener('submit', handleSubmit)
    }
  }, [])

  return (
    <>
      <input name="submissionId" type="hidden" value={submissionId} />
      <button
        aria-busy={isSubmitting}
        className={`${className} inline-flex items-center justify-center gap-2 disabled:cursor-wait disabled:opacity-75`}
        disabled={isSubmitting}
        ref={buttonRef}
        type="submit"
      >
        {isSubmitting ? (
          <>
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
            />
            <span>{loadingLabel}</span>
          </>
        ) : (
          children
        )}
      </button>
    </>
  )
}

function createSubmissionId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}
