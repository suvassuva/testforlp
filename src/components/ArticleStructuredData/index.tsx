import type { Post } from '@/payload-types'
import { buildArticleStructuredData, serializeStructuredData } from '@/lib/articleStructuredData'

export function ArticleStructuredData({ post }: { post: Post }) {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: serializeStructuredData(buildArticleStructuredData(post)),
      }}
      id={`article-structured-data-${post.id}`}
      type="application/ld+json"
    />
  )
}
