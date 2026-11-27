import { NextResponse } from 'next/server'

export function isSafeRelativePath(location: string) {
  // Browsers treat "/\\host" like "//host", and strip tabs/newlines, so reject
  // backslashes and control characters as well as protocol-relative URLs.
  return (
    location.startsWith('/') &&
    !location.startsWith('//') &&
    !/[\\\u0000-\u001F\u007F]/.test(location)
  )
}

export function redirectToPath(location: string, status = 303) {
  if (!isSafeRelativePath(location)) {
    throw new Error('Redirect location must be a same-origin path.')
  }

  return new NextResponse(null, {
    status,
    headers: {
      Location: location,
    },
  })
}
