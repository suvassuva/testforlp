import type React from 'react'
import type { Page, Post } from '@/payload-types'

import { getCachedDocumentByID } from '@/utilities/getDocument'
import { getCachedRedirects } from '@/utilities/getRedirects'
import {
  getReferenceRedirectDestination,
  normalizeRedirectDestination,
} from '@/utilities/redirectURL'
import { notFound, permanentRedirect } from 'next/navigation'

interface Props {
  disableNotFound?: boolean
  url: string
}

/* This component helps us with SSR based dynamic redirects */
export const PayloadRedirects: React.FC<Props> = async ({ disableNotFound, url }) => {
  const redirects = await getCachedRedirects()()

  const redirectItem = redirects.find((redirect) => redirect.from === url)

  if (redirectItem) {
    if (redirectItem.to?.url) {
      permanentRedirect(normalizeRedirectDestination(redirectItem.to.url))
    }

    const reference = redirectItem.to?.reference
    if (reference) {
      const document =
        typeof reference.value === 'object'
          ? reference.value
          : ((await getCachedDocumentByID(reference.relationTo, reference.value)()) as Page | Post)
      const redirectURL = getReferenceRedirectDestination(reference.relationTo, document?.slug)

      if (redirectURL) permanentRedirect(redirectURL)
    }
  }

  if (disableNotFound) return null

  notFound()
}
