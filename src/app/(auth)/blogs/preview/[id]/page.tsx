import type { Metadata } from 'next'

import configPromise from '@payload-config'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getRecommendedPosts } from '@/lib/recommendedPosts'
import { PostDetail } from '@/components/PostDetail'
import { ClosePreviewButton } from './ClosePreviewButton'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Blog preview | Attica Gold Company',
}

export default async function BlogPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
  if (!session) redirect('/auth/login')

  const { id } = await params
  const payload = await getPayload({ config: configPromise })
  const post = await payload
    .findByID({
      id,
      collection: 'posts',
      depth: 2,
      draft: true,
      overrideAccess: true,
    })
    .catch(() => null)

  if (!post) notFound()

  const relatedPosts = await getRecommendedPosts({ excludeIDs: [post.id] })

  return (
    <div>
      <div className="sticky top-0 z-30 flex items-center justify-between bg-[#29364d] px-5 py-2 text-sm text-white">
        <span>
          Draft preview — {post._status === 'published' ? 'published' : 'not yet posted live'}
        </span>
        <ClosePreviewButton />
      </div>
      <PostDetail post={post} relatedPosts={relatedPosts} />
    </div>
  )
}
