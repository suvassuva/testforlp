import { MapPin, Phone } from 'lucide-react'
import React from 'react'

import type { BlogCtaBlock as BlogCtaBlockProps } from '@/payload-types'

import { cn } from '@/utilities/ui'

type Props = {
  className?: string
} & BlogCtaBlockProps

export const BlogCtaBlock: React.FC<Props> = ({ body, className, heading, phone }) => {
  const phoneDigits = (phone || '').replace(/[^+\d]/g, '')

  return (
    <div
      className={cn(
        'not-prose my-10 rounded-2xl bg-gradient-to-br from-[#287f71] to-[#1d5f55] p-8 text-white shadow-lg',
        className,
      )}
    >
      {heading ? <p className="text-2xl font-bold leading-snug text-white">{heading}</p> : null}
      {body ? <p className="mt-3 text-base leading-relaxed text-white/90">{body}</p> : null}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        {phoneDigits ? (
          <a
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white px-6 py-3 text-sm font-bold text-[#1d5f55] no-underline transition hover:bg-[#f0f7f5]"
            href={`tel:${phoneDigits}`}
          >
            <Phone className="h-4 w-4 shrink-0" />
            Call {phone}
          </a>
        ) : null}
        <a
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-white/70 px-6 py-3 text-sm font-bold text-white no-underline transition hover:bg-white/10"
          href="/branches"
        >
          <MapPin className="h-4 w-4 shrink-0" />
          Find your nearest branch
        </a>
      </div>
    </div>
  )
}
