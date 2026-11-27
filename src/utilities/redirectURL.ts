type RedirectCollection = 'pages' | 'posts'

function addTrailingSlash(pathname: string) {
  if (pathname === '/' || pathname.endsWith('/') || /\/[^/]+\.[^/]+$/.test(pathname)) {
    return pathname
  }

  return `${pathname}/`
}

export function normalizeRedirectDestination(destination: string) {
  if (/^https?:\/\//i.test(destination)) {
    const url = new URL(destination)
    url.pathname = addTrailingSlash(url.pathname)
    return url.toString()
  }

  if (!destination.startsWith('/')) return destination

  const url = new URL(destination, 'https://redirect.local')
  return `${addTrailingSlash(url.pathname)}${url.search}${url.hash}`
}

export function getReferenceRedirectDestination(
  collection: RedirectCollection,
  slug?: string | null,
) {
  if (!slug) return null
  if (collection === 'pages' && slug === 'home') return '/'

  return normalizeRedirectDestination(collection === 'posts' ? `/blogs/${slug}` : `/${slug}`)
}
