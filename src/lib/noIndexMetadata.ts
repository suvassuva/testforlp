import type { Metadata } from 'next'

export const NOINDEX_FOLLOW_ROBOTS: Metadata['robots'] = {
  follow: true,
  googleBot: {
    follow: true,
    index: false,
  },
  index: false,
}

export function withNoIndex(metadata: Metadata): Metadata {
  return {
    ...metadata,
    robots: NOINDEX_FOLLOW_ROBOTS,
  }
}
