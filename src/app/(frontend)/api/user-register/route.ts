import { NextRequest } from 'next/server'

import { registerUserCredentials } from '@/lib/adminAuth'
import { isSafeRelativePath, redirectToPath } from '@/utilities/redirectToPath'

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const name = String(formData.get('name') || '')
  const email = String(formData.get('email') || '')
  const password = String(formData.get('password') || '')
  const confirmPassword = String(formData.get('confirmPassword') || '')
  const redirect = getSafeRedirect(String(formData.get('redirect') || ''))

  if (password !== confirmPassword) {
    return redirectToPath(buildRegisterRedirect('mismatch', redirect))
  }

  const result = await registerUserCredentials({ email, name, password })

  if ('error' in result) {
    return redirectToPath(buildRegisterRedirect(result.error ?? 'invalid', redirect))
  }

  const loginUrl = redirect
    ? `/login?registered=success&redirect=${encodeURIComponent(redirect)}`
    : '/login?registered=success'

  return redirectToPath(loginUrl)
}

function buildRegisterRedirect(error: string, redirect: string) {
  return redirect
    ? `/register?error=${encodeURIComponent(error)}&redirect=${encodeURIComponent(redirect)}`
    : `/register?error=${encodeURIComponent(error)}`
}

function getSafeRedirect(value: string) {
  if (!value || !isSafeRelativePath(value)) return ''
  return value
}
