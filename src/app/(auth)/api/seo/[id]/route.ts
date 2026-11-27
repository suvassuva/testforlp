import { revalidateTag } from 'next/cache'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { deleteStaticSeoEntry } from '@/lib/staticSeo'

type Args = { params: Promise<{ id: string }> }

export async function DELETE(_request: Request, { params }: Args) {
  const cookieStore = await cookies()
  if (!parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  const id = Number((await params).id)
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ message: 'Invalid SEO record.' }, { status: 422 })
  }

  await deleteStaticSeoEntry(id)
  revalidateTag('static-seo', 'max')
  return NextResponse.json({ message: 'SEO override removed. Code defaults are active again.' })
}
