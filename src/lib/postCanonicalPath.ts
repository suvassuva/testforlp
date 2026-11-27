import type { Post } from '@/payload-types'

export function getPostRootPath(slug: string) {
  return `/${encodeURIComponent(decodeURIComponent(slug))}/`
}

export function getPostPublicPath(post: Pick<Post, 'slug'>) {
  return `/blogs${getPostRootPath(post.slug)}`
}

export function normalizeConfiguredPostCanonical(value: string, slug: string) {
  if (!value) return value

  try {
    const canonicalURL = new URL(value, 'https://canonical.local')
    canonicalURL.pathname = getPostPublicPath({ slug })
    canonicalURL.search = ''
    canonicalURL.hash = ''

    return URL.canParse(value) ? canonicalURL.toString() : canonicalURL.pathname
  } catch {
    return value
  }
}
