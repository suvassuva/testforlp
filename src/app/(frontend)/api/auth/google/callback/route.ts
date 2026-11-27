import { NextRequest } from 'next/server'

import {
  createUserSessionCookie,
  loginOrLinkGoogleUser,
  USER_SESSION_COOKIE,
} from '@/lib/adminAuth'
import {
  createGoogleSignupCookie,
  exchangeGoogleCodeForProfile,
  getSafeRedirect,
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_SIGNUP_COOKIE,
  parseGoogleOAuthState,
} from '@/lib/googleAuth'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const returnedState = request.nextUrl.searchParams.get('state')
  const storedState = parseGoogleOAuthState(request.cookies.get(GOOGLE_OAUTH_STATE_COOKIE)?.value)

  if (!code || !returnedState || !storedState || returnedState !== storedState.nonce) {
    return redirectWithClearedState('/login?error=google')
  }

  try {
    const profile = await exchangeGoogleCodeForProfile({
      code,
      origin: request.nextUrl.origin,
    })

    if (storedState.mode === 'signup') {
      const redirect = getSafeRedirect(storedState.redirect)
      const response = redirectWithClearedState(
        redirect
          ? `/register/google/password?redirect=${encodeURIComponent(redirect)}`
          : '/register/google/password',
      )
      response.cookies.set({
        name: GOOGLE_SIGNUP_COOKIE,
        value: createGoogleSignupCookie(profile, redirect),
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: 15 * 60,
      })
      return response
    }

    const user = await loginOrLinkGoogleUser(profile)

    if (!user) {
      return redirectWithClearedState('/login?error=google_not_registered')
    }

    const response = redirectWithClearedState(
      withLoginSuccessParam(getSafeRedirect(storedState.redirect) || '/'),
    )
    response.cookies.set({
      name: USER_SESSION_COOKIE,
      value: createUserSessionCookie(user),
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    })

    return response
  } catch {
    return redirectWithClearedState('/login?error=google')
  }
}

function redirectWithClearedState(path: string) {
  const response = redirectToPath(path)
  response.cookies.set({
    name: GOOGLE_OAUTH_STATE_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
  return response
}

function withLoginSuccessParam(path: string) {
  const [pathWithQuery, hash = ''] = path.split('#')
  const [pathname, query = ''] = pathWithQuery.split('?')
  const params = new URLSearchParams(query)
  params.set('login', 'success')

  return `${pathname}?${params.toString()}${hash ? `#${hash}` : ''}`
}
