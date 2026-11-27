import configPromise from '@payload-config'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

export const dynamic = 'force-dynamic'

// Custom internal links added by reviewers in the blog dashboard. Stored as
// one JSON array in Payload's database-backed key-value store (payload-kv),
// shared across all admins and all posts.
const KV_KEY = 'blog-review:custom-internal-links'

type StoredLink = { context: string; title: string; url: string }

async function isAuthenticated() {
  const cookieStore = await cookies()
  return Boolean(parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))
}

async function readLinks() {
  const payload = await getPayload({ config: configPromise })
  return { links: (await payload.kv.get<StoredLink[]>(KV_KEY)) || [], payload }
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  const { links } = await readLinks()
  return NextResponse.json({ links })
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  const body = (await request.json().catch(() => null)) as Partial<StoredLink> | null
  const title = String(body?.title || '').trim().slice(0, 200)
  const url = String(body?.url || '').trim().slice(0, 1000)
  const context = String(body?.context || '').trim().slice(0, 500)

  if (!title || !/^(?:https?:\/\/|\/)/i.test(url)) {
    return NextResponse.json(
      { message: 'A title and a valid URL (starting with / or https://) are required.' },
      { status: 422 },
    )
  }

  const { links, payload } = await readLinks()
  const next = [{ context, title, url }, ...links.filter((link) => link.url !== url)]
  await payload.kv.set(KV_KEY, next)

  return NextResponse.json({ links: next }, { status: 201 })
}

export async function DELETE(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  const url = new URL(request.url).searchParams.get('url')?.trim()
  if (!url) {
    return NextResponse.json({ message: 'A url parameter is required.' }, { status: 422 })
  }

  const { links, payload } = await readLinks()
  const next = links.filter((link) => link.url !== url)
  await payload.kv.set(KV_KEY, next)

  return NextResponse.json({ links: next })
}
