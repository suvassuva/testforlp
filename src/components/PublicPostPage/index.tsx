import type { Post } from '@/payload-types'

import { LivePreviewListener } from '@/components/LivePreviewListener'
import { PostDetail } from '@/components/PostDetail'
import { getRecommendedPosts } from '@/lib/recommendedPosts'
import PageClient from '@/app/(frontend)/[slug]/page.client'

export async function PublicPostPage({ draft, post }: { draft: boolean; post: Post }) {
  const relatedPosts = await getRecommendedPosts({
    excludeIDs: [post.id],
  })

  return (
    <>
      <PageClient />
      {draft && <LivePreviewListener />}
      <PostDetail post={post} relatedPosts={relatedPosts} />
    </>
  )
}
