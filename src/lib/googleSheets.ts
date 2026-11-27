import { createSign } from 'node:crypto'

type ServiceAccountCredentials = {
  client_email: string
  private_key: string
  token_uri?: string
}

type CachedToken = {
  accessToken: string
  expiresAt: number
}

declare global {
  var atticaGoogleSheetsToken: CachedToken | undefined
}

export class GoogleSheetsError extends Error {
  status: number

  constructor(message: string, status = 500) {
    super(message)
    this.name = 'GoogleSheetsError'
    this.status = status
  }
}

function getCredentials(): ServiceAccountCredentials {
  const value = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim()

  if (!value) {
    throw new GoogleSheetsError('GOOGLE_SERVICE_ACCOUNT_JSON is not configured.', 503)
  }

  try {
    const credentials = JSON.parse(value) as Partial<ServiceAccountCredentials>

    if (!credentials.client_email || !credentials.private_key) {
      throw new Error('Missing client_email or private_key')
    }

    return {
      client_email: credentials.client_email,
      private_key: credentials.private_key.replace(/\\n/g, '\n'),
      token_uri: credentials.token_uri,
    }
  } catch {
    throw new GoogleSheetsError('GOOGLE_SERVICE_ACCOUNT_JSON is not valid service-account JSON.', 503)
  }
}

function encodeJson(value: unknown) {
  return Buffer.from(JSON.stringify(value)).toString('base64url')
}

async function getAccessToken() {
  const cached = globalThis.atticaGoogleSheetsToken

  if (cached && cached.expiresAt > Date.now() + 60_000) {
    return cached.accessToken
  }

  const credentials = getCredentials()
  const now = Math.floor(Date.now() / 1000)
  const tokenUri = credentials.token_uri || 'https://oauth2.googleapis.com/token'
  const unsignedToken = [
    encodeJson({ alg: 'RS256', typ: 'JWT' }),
    encodeJson({
      aud: tokenUri,
      exp: now + 3600,
      iat: now,
      iss: credentials.client_email,
      scope: 'https://www.googleapis.com/auth/spreadsheets',
    }),
  ].join('.')
  const signer = createSign('RSA-SHA256')
  signer.update(unsignedToken)
  signer.end()
  const assertion = `${unsignedToken}.${signer.sign(credentials.private_key, 'base64url')}`
  const response = await fetch(tokenUri, {
    body: new URLSearchParams({
      assertion,
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    }),
    cache: 'no-store',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    method: 'POST',
  })
  const payload = (await response.json().catch(() => null)) as
    | { access_token?: string; error_description?: string; expires_in?: number }
    | null

  if (!response.ok || !payload?.access_token) {
    throw new GoogleSheetsError(
      payload?.error_description || 'Google rejected the service-account credentials.',
      502,
    )
  }

  globalThis.atticaGoogleSheetsToken = {
    accessToken: payload.access_token,
    expiresAt: Date.now() + (payload.expires_in || 3600) * 1000,
  }

  return payload.access_token
}

export async function googleSheetsRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const accessToken = await getAccessToken()
  let response: Response

  try {
    response = await fetch(`https://sheets.googleapis.com/v4/${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch (error) {
    throw new GoogleSheetsError(
      `Could not connect to Google Sheets. ${error instanceof Error ? error.message : String(error)}`,
      502,
    )
  }

  const payload = (await response.json().catch(() => null)) as
    | { error?: { message?: string } }
    | null

  if (!response.ok) {
    const googleMessage = payload?.error?.message
    const setupHint =
      response.status === 403
        ? ' Enable the Google Sheets API and share the sheet with the service-account email as an Editor.'
        : ''

    throw new GoogleSheetsError(
      `${googleMessage || 'Google Sheets request failed.'}${setupHint}`,
      response.status === 403 ? 503 : 502,
    )
  }

  return payload as T
}

export function quoteSheetTitle(title: string) {
  return `'${title.replaceAll("'", "''")}'`
}
