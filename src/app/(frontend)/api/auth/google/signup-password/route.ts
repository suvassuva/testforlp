import { NextRequest } from 'next/server'

import {
  createUserSessionCookie,
  registerGoogleUserWithPassword,
  USER_SESSION_COOKIE,
} from '@/lib/adminAuth'
import {
  GOOGLE_SIGNUP_COOKIE,
  getSafeRedirect,
  parseGoogleSignupCookie,
} from '@/lib/googleAuth'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function POST(request: NextRequest) {
  const signupProfile = parseGoogleSignupCookie(request.cookies.get(GOOGLE_SIGNUP_COOKIE)?.value)
  const formData = await request.formData()
  const password = String(formData.get('password') || '')
  const confirmPassword = String(formData.get('confirmPassword') || '')
  const redirect = getSafeRedirect(String(formData.get('redirect') || signupProfile?.redirect || ''))

  if (!signupProfile) {
    return redirectToPath('/register?error=google_expired')
  }

  if (password !== confirmPassword) {
    return redirectToPath(buildPasswordRedirect('mismatch', redirect))
  }

  const result = await registerGoogleUserWithPassword({ password, profile: signupProfile })

  if ('error' in result) {
    return redirectToPath(buildPasswordRedirect(result.error ?? 'invalid', redirect))
  }

  const response = redirectToPath(withLoginSuccessParam(redirect || '/'))
  response.cookies.set({
    name: USER_SESSION_COOKIE,
    value: createUserSessionCookie(result.user),
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  })
  response.cookies.set({
    name: GOOGLE_SIGNUP_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })

  return response
}

function buildPasswordRedirect(error: string, redirect: string) {
  return redirect
    ? `/register/google/password?error=${encodeURIComponent(error)}&redirect=${encodeURIComponent(redirect)}`
    : `/register/google/password?error=${encodeURIComponent(error)}`
}

function withLoginSuccessParam(path: string) {
  const [pathWithQuery, hash = ''] = path.split('#')
  const [pathname, query = ''] = pathWithQuery.split('?')
  const params = new URLSearchParams(query)
  params.set('login', 'success')

  return `${pathname}?${params.toString()}${hash ? `#${hash}` : ''}`
}
