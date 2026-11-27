export const ADMIN_PASSWORD_MIN_LENGTH = 15
export const ADMIN_PASSWORD_MAX_BYTES = 72

export function isValidAdminPassword(password: string) {
  return (
    password.length >= ADMIN_PASSWORD_MIN_LENGTH &&
    new TextEncoder().encode(password).byteLength <= ADMIN_PASSWORD_MAX_BYTES
  )
}
