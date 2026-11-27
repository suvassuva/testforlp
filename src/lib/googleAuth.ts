import { isSafeRelativePath } from '@/utilities/redirectToPath'
import { createHmac, randomBytes, timingSafeEqual } from 'crypto'

export const GOOGLE_OAUTH_STATE_COOKIE = 'attica_google_oauth_state'
export const GOOGLE_SIGNUP_COOKIE = 'attica_google_signup'

export type GoogleOAuthMode = 'login' | 'signup'

export type GoogleOAuthState = {
  exp: number
  mode: GoogleOAuthMode
  nonce: string
  redirect: string
}

export type GoogleProfile = {
  email: string
  emailVerified: boolean
  name: string
  picture: string | null
  sub: string
}

export type GoogleSignupPayload = GoogleProfile & {
  exp: number
  redirect: string
}

function getSigningSecret() {
  return process.env.PAYLOAD_SECRET || process.env.CRON_SECRET || 'attica-admin-dev-secret'
}

function sign(value: string) {
  return createHmac('sha256', getSigningSecret()).update(value).digest('base64url')
}

function encodeSignedPayload(payload: unknown) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${encodedPayload}.${sign(encodedPayload)}`
}

function decodeSignedPayload<T>(value?: string): T | null {
  if (!value) return null

  const [encodedPayload, signature] = value.split('.')
  if (!encodedPayload || !signature) return null

  const expectedSignature = sign(encodedPayload)
  const signatureBuffer = Buffer.from(signature)
  const expectedSignatureBuffer = Buffer.from(expectedSignature)

  if (
    signatureBuffer.length !== expectedSignatureBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedSignatureBuffer)
  ) {
    return null
  }

  try {
    return JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as T
  } catch {
    return null
  }
}

export function createGoogleOAuthState({
  mode,
  redirect,
}: {
  mode: GoogleOAuthMode
  redirect: string
}) {
  const state: GoogleOAuthState = {
    exp: Math.floor(Date.now() / 1000) + 10 * 60,
    mode,
    nonce: randomBytes(24).toString('base64url'),
    redirect,
  }

  return {
    state,
    value: encodeSignedPayload(state),
  }
}

export function parseGoogleOAuthState(value?: string) {
  const state = decodeSignedPayload<GoogleOAuthState>(value)

  if (!state?.nonce || !state.mode || !state.exp || state.exp < Math.floor(Date.now() / 1000)) {
    return null
  }

  if (state.mode !== 'login' && state.mode !== 'signup') {
    return null
  }

  return state
}

export function createGoogleSignupCookie(profile: GoogleProfile, redirect: string) {
  return encodeSignedPayload({
    ...profile,
    exp: Math.floor(Date.now() / 1000) + 15 * 60,
    redirect,
  } satisfies GoogleSignupPayload)
}

export function parseGoogleSignupCookie(value?: string) {
  const payload = decodeSignedPayload<GoogleSignupPayload>(value)

  if (!payload?.email || !payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
    return null
  }

  return payload
}

export function getGoogleRedirectUri(origin: string) {
  return process.env.GOOGLE_REDIRECT_URI || `${origin}/api/auth/google/callback`
}

export function getSafeRedirect(value?: string | null) {
  if (!value || !isSafeRelativePath(value)) return ''
  return value
}

export async function exchangeGoogleCodeForProfile({
  code,
  origin,
}: {
  code: string
  origin: string
}): Promise<GoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    throw new Error('Google OAuth is not configured.')
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: 'authorization_code',
      redirect_uri: getGoogleRedirectUri(origin),
    }),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    method: 'POST',
  })

  const tokenPayload = (await tokenResponse.json().catch(() => null)) as {
    access_token?: string
    error_description?: string
  } | null

  if (!tokenResponse.ok || !tokenPayload?.access_token) {
    throw new Error(tokenPayload?.error_description || 'Google sign-in failed.')
  }

  const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: {
      Authorization: `Bearer ${tokenPayload.access_token}`,
    },
  })
  const profile = (await profileResponse.json().catch(() => null)) as {
    email?: string
    email_verified?: boolean
    name?: string
    picture?: string
    sub?: string
  } | null

  if (!profileResponse.ok || !profile?.sub || !profile.email || !profile.email_verified) {
    throw new Error('Google account email is not verified.')
  }

  return {
    email: profile.email.trim().toLowerCase(),
    emailVerified: Boolean(profile.email_verified),
    name: profile.name?.trim() || profile.email.split('@')[0],
    picture: profile.picture || null,
    sub: profile.sub,
  }
}
