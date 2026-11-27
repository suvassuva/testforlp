import type { Metadata } from 'next'

import { BlogIndexPage } from '@/components/BlogIndexPage'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { notFound } from 'next/navigation'

export const revalidate = 600

type Args = { params: Promise<{ pageNumber: string }> }

export default async function BlogPaginationPage({ params }: Args) {
  const { pageNumber } = await params
  const page = Number.parseInt(pageNumber, 10)
  if (!Number.isInteger(page) || page < 2) notFound()

  const payload = await getPayload({ config: configPromise })
  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    draft: false,
    limit: 12,
    overrideAccess: false,
    page,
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
  if (page > posts.totalPages) notFound()

  return (
    <BlogIndexPage
      categories={categories.docs}
      page={posts.page || page}
      posts={posts.docs}
      totalDocs={posts.totalDocs}
      totalPages={posts.totalPages}
    />
  )
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { pageNumber } = await params
  return {
    alternates: { canonical: `/blogs/page/${pageNumber}/` },
    title: `Gold Insights – Page ${pageNumber} | Attica Gold Company`,
  }
}
