import type { Metadata } from 'next'

import { BlogIndexPage } from '@/components/BlogIndexPage'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import configPromise from '@payload-config'
import { getPayload } from 'payload'

export const revalidate = 600

const fallbackMetadata: Metadata = {
  alternates: { canonical: '/blogs/' },
  description:
    'Expert guidance on gold rates, purity, valuation and how to sell gold safely from Attica Gold Company.',
  title: 'Gold Insights & Selling Guides | Attica Gold Company',
}

export default async function BlogPage() {
  const payload = await getPayload({ config: configPromise })
  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    draft: false,
    limit: 12,
    overrideAccess: false,
    page: 1,
    select: {
      categories: true,
      content: true,
      excerpt: true,
      heroImage: true,
      meta: true,
      populatedAuthors: true,
      publishedAt: true,
      slug: true,
      title: true,
      wordpressAuthorName: true,
    },
    sort: '-publishedAt',
    where: { _status: { equals: 'published' } },
  })
  const categories = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 100,
    overrideAccess: false,
    pagination: false,
    select: { breadcrumbs: true, slug: true, title: true },
    sort: 'id',
  })

  return (
    <>
      <StaticSeoScripts path="/blogs" />
      <BlogIndexPage
        categories={categories.docs}
        page={posts.page || 1}
        posts={posts.docs}
        totalDocs={posts.totalDocs}
        totalPages={posts.totalPages}
      />
    </>
  )
}

export function generateMetadata() {
  return buildStaticSeoMetadata('/blogs', fallbackMetadata)
}
