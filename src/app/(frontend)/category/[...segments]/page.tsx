import type { Metadata } from 'next'

import { BlogArchive } from '@/components/BlogArchive'
import { Pagination } from '@/components/Pagination'
import type { Category } from '@/payload-types'
import { getServerSideURL } from '@/utilities/getURL'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { notFound } from 'next/navigation'
import { cache } from 'react'

export const revalidate = 600

type Args = { params: Promise<{ segments: string[] }> }

export default async function CategoryArchivePage({ params }: Args) {
  const { segments } = await params
  const context = await getCategoryContext(segments)
  if (!context) notFound()

  const payload = await getPayload({ config: configPromise })
  const posts = await payload.find({
    collection: 'posts',
    depth: 1,
    draft: false,
    limit: 12,
    overrideAccess: false,
    page: context.page,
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
    where: {
      and: [
        { _status: { equals: 'published' } },
        { categories: { in: [context.category.id] } },
      ],
    },
  })
  if (context.page > Math.max(posts.totalPages, 1)) notFound()

  const archivePath = `/category/${context.categoryPath}`

  return (
    <main className="bg-[#fffaf5] text-[#27211f]">
      <header className="bg-[#b71920] pb-16 pt-32 text-white md:pb-20 md:pt-36">
        <div className="container">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd17b]">Blog category</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-6xl">{context.category.title}</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-red-100 md:text-base">
            Articles and practical guidance from Attica Gold Company about {context.category.title.toLowerCase()}.
          </p>
        </div>
      </header>

      <section className="container py-12 md:py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-3xl font-bold tracking-tight">Latest articles</h2>
          <p className="text-sm text-neutral-500">{posts.totalDocs} articles</p>
        </div>
        <BlogArchive posts={posts.docs} />
        {posts.totalPages > 1 ? (
          <Pagination
            basePath={`${archivePath}/page`}
            firstPagePath={archivePath}
            page={posts.page || context.page}
            totalPages={posts.totalPages}
          />
        ) : null}
      </section>
    </main>
  )
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { segments } = await params
  const context = await getCategoryContext(segments)
  if (!context) return {}

  const baseURL = getServerSideURL()
  const pageSuffix = context.page > 1 ? `/page/${context.page}` : ''
  const canonical = `${baseURL}/category/${context.categoryPath}${pageSuffix}/`
  return {
    alternates: { canonical },
    description: `Read Attica Gold Company articles about ${context.category.title}.`,
    openGraph: { title: context.category.title, url: canonical },
    title: `${context.category.title}${context.page > 1 ? ` – Page ${context.page}` : ''} | Attica Gold Company`,
  }
}

const getCategoryContext = cache(async (rawSegments: string[]) => {
  const segments = rawSegments.map(decodeURIComponent)
  let page = 1
  if (segments.length >= 3 && segments.at(-2) === 'page') {
    page = Number.parseInt(segments.at(-1) || '', 10)
    segments.splice(-2)
  }
  if (!segments.length || !Number.isInteger(page) || page < 1) return null

  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'categories',
    depth: 0,
    limit: 100,
    overrideAccess: false,
    pagination: false,
  })
  const category = result.docs.find((item) => item.slug === segments.at(-1))
  if (!category) return null

  const categoryPath = buildCategoryPath(category, result.docs)
  if (categoryPath !== segments.join('/')) return null
  return { category, categoryPath, page }
})

function buildCategoryPath(category: Category, categories: Category[]) {
  const path = [category.slug]
  const categoriesByID = new Map(categories.map((item) => [item.id, item]))
  let parentID = typeof category.parent === 'object' ? category.parent?.id : category.parent
  const visited = new Set<number>()

  while (parentID && !visited.has(parentID)) {
    visited.add(parentID)
    const parent = categoriesByID.get(parentID)
    if (!parent) break
    path.unshift(parent.slug)
    parentID = typeof parent.parent === 'object' ? parent.parent?.id : parent.parent
  }
  return path.join('/')
}
