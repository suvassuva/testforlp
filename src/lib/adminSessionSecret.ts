const DEVELOPMENT_SESSION_SECRET = 'attica-local-admin-session-secret-do-not-use-in-production'

export function getAdminSessionSecret() {
  const secret = (process.env.ADMIN_SESSION_SECRET || process.env.PAYLOAD_SECRET || '').trim()

  if (process.env.NODE_ENV === 'production') {
    if (!secret || secret.length < 32 || /^(your|change|replace)[-_ ]/i.test(secret)) {
      throw new Error(
        'ADMIN_SESSION_SECRET (or PAYLOAD_SECRET) must be a non-placeholder secret of at least 32 characters in production.',
      )
    }
  }

  return secret || DEVELOPMENT_SESSION_SECRET
}
