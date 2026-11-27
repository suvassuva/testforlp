import { BlogArchive, type BlogPost } from '@/components/BlogArchive'
import { Pagination } from '@/components/Pagination'
import type { Category } from '@/payload-types'
import Link from 'next/link'

export function BlogIndexPage({
  categories,
  page,
  posts,
  totalDocs,
  totalPages,
}: {
  categories: Pick<Category, 'breadcrumbs' | 'id' | 'slug' | 'title'>[]
  page: number
  posts: BlogPost[]
  totalDocs: number
  totalPages: number
}) {
  const start = totalDocs === 0 ? 0 : (page - 1) * 12 + 1
  const end = Math.min(page * 12, totalDocs)

  return (
    <main className="bg-[#fffaf5] text-[#27211f]">
      <section className="container py-8 md:py-10">
        <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_250px] xl:items-start">
          <div>
            <div className="mb-8 flex flex-col justify-between gap-3 border-b border-[#ead8c4] pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c47a20]">
                  Attica Knowledge Centre
                </p>
                <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                  Latest articles
                </h1>
              </div>
              <p className="text-sm text-neutral-500">
                Showing {start}-{end} of {totalDocs} articles
              </p>
            </div>

            <div>
              <BlogArchive posts={posts} />
            </div>

            {totalPages > 1 ? (
              <div className="mt-12 bg-white px-4">
                <Pagination
                  basePath="/blogs/page"
                  firstPagePath="/blogs"
                  page={page}
                  totalPages={totalPages}
                />
              </div>
            ) : null}
          </div>

          <aside className="bg-white p-5 xl:sticky xl:top-24">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c47a20]">
              Browse topics
            </p>
            <h2 className="mt-2 text-2xl font-bold text-neutral-950">Categories</h2>
            <nav className="mt-5 divide-y divide-[#eee2d7]" aria-label="Blog categories">
              {categories.map((category) => {
                const path = category.breadcrumbs?.at(-1)?.url || `/${category.slug}`
                const depth = Math.max(0, (category.breadcrumbs?.length || 1) - 1)
                return (
                  <Link
                    className="block py-3 text-sm font-semibold text-neutral-700 transition hover:text-[#b71920]"
                    href={`/category${path}`}
                    key={category.id}
                    style={{ paddingLeft: `${depth * 0.75}rem` }}
                  >
                    {category.title}
                  </Link>
                )
              })}
            </nav>
          </aside>
        </div>
      </section>
    </main>
  )
}
