import { NextRequest, NextResponse } from 'next/server'

import {
  createGoogleOAuthState,
  getGoogleRedirectUri,
  getSafeRedirect,
  GOOGLE_OAUTH_STATE_COOKIE,
  type GoogleOAuthMode,
} from '@/lib/googleAuth'
import { redirectToPath } from '@/utilities/redirectToPath'

export async function GET(request: NextRequest) {
  const modeParam = request.nextUrl.searchParams.get('mode')
  const mode: GoogleOAuthMode = modeParam === 'signup' ? 'signup' : 'login'
  const redirect = getSafeRedirect(request.nextUrl.searchParams.get('redirect'))
  const clientId = process.env.GOOGLE_CLIENT_ID

  if (!clientId) {
    return redirectToPath('/login?error=google_config')
  }

  const { state, value } = createGoogleOAuthState({ mode, redirect })
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', getGoogleRedirectUri(request.nextUrl.origin))
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', 'openid email profile')
  authUrl.searchParams.set('state', state.nonce)
  authUrl.searchParams.set('prompt', 'select_account')

  const response = NextResponse.redirect(authUrl, 303)
  response.cookies.set({
    name: GOOGLE_OAUTH_STATE_COOKIE,
    value,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 10 * 60,
  })

  return response
}
