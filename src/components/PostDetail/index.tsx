import type { Post } from '@/payload-types'

import { BlogInsights } from '@/components/BlogInsights'
import type { BlogPost } from '@/components/BlogArchive'
import { ArticleStructuredData } from '@/components/ArticleStructuredData'
import { BlogRichTextDisclosure } from '@/components/BlogRichTextDisclosure'
import { BlogValuationForm } from '@/components/BlogValuationForm'
import { Media } from '@/components/Media'
import RichText from '@/components/RichText'
import { getUserFormProfile } from '@/lib/userFormProfile'
import { formatPublicAuthorName } from '@/utilities/formatPublicAuthorName'
import { getReadingTime } from '@/utilities/getReadingTime'
import { postExcerpt } from '@/utilities/postExcerpt'
import { ArrowLeft, Gem } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'
import Skeleton from 'react-loading-skeleton'
import 'react-loading-skeleton/dist/skeleton.css'

export async function PostDetail({ post, relatedPosts }: { post: Post; relatedPosts: BlogPost[] }) {
  const userProfile = await getUserFormProfile()
  const image = post.heroImage || post.meta?.image
  const author = formatPublicAuthorName(
    post.populatedAuthors?.find((item) => item.name)?.name || post.wordpressAuthorName,
  )
  const categoryDocs = post.categories?.filter(
    (category) => typeof category === 'object' && category !== null,
  )

  return (
    <article className="bg-[#fffaf5] text-neutral-800">
      <ArticleStructuredData post={post} />
      <header className="container !max-w-[1500px] pt-6 md:pt-8">
        <nav
          className="flex flex-wrap items-center gap-2 text-sm text-neutral-500"
          aria-label="Breadcrumb"
        >
          <Link className="transition hover:text-[#b71920]" href="/">
            Home
          </Link>
          <span>/</span>
          <Link className="transition hover:text-[#b71920]" href="/blogs">
            Blogs
          </Link>
          {categoryDocs?.[0] ? (
            <>
              <span>/</span>
              <Link
                className="transition hover:text-[#b71920]"
                href={`/category${categoryDocs[0].breadcrumbs?.at(-1)?.url || `/${categoryDocs[0].slug}`}`}
              >
                {categoryDocs[0].title}
              </Link>
            </>
          ) : null}
        </nav>
      </header>

      <div className="container !max-w-[1500px] pb-16 pt-4 md:pt-5">
        <div className="grid gap-10 xl:grid-cols-[260px_minmax(0,1fr)_360px] xl:items-start xl:gap-0">
          <aside
            className="blog-richtext prose prose-sm hidden max-h-[calc(100vh-7rem)] overflow-y-auto xl:sticky xl:top-24 xl:block"
            data-blog-toc-sidebar
          >
            <div className="pr-6" data-blog-toc-skeleton>
              <div className="pb-[0.2rem] leading-none">
                <Skeleton
                  baseColor="#eadfd5"
                  borderRadius={4}
                  height={19}
                  highlightColor="#f7f2ee"
                  width={138}
                />
              </div>
              <div className="text-[14px] leading-[1.55]">
                {[
                  ['94%', '58%'],
                  ['76%'],
                  ['88%', '42%'],
                  ['65%'],
                  ['97%', '54%'],
                  ['71%'],
                  ['82%'],
                  ['91%', '47%'],
                  ['68%'],
                  ['86%', '61%'],
                ].map((lines, itemIndex) => (
                  <div className="py-[0.35rem]" key={`toc-skeleton-${itemIndex}`}>
                    {lines.map((width, lineIndex) => (
                      <Skeleton
                        baseColor="#eee7e1"
                        highlightColor="#faf7f4"
                        key={`${width}-${lineIndex}`}
                        width={width}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="mr-6 mt-2 border-t border-neutral-200 pt-3" data-blog-back-link>
              <Link
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#b71920] no-underline transition hover:underline hover:underline-offset-4"
                href="/blogs"
              >
                <ArrowLeft className="h-4 w-4" /> Back to blog home
              </Link>
            </div>
          </aside>

          <main className="min-w-0 overflow-hidden">
            <div className="bg-white px-4 py-6 md:px-7 md:py-8">
              <div className="pb-8">
                <h1 className="text-2xl font-bold leading-[1.15] tracking-tight text-neutral-950 md:text-3xl">
                  {post.title}
                </h1>
                {post.excerpt || post.meta?.description ? (
                  <p className="mt-5 max-w-3xl text-base leading-8 text-neutral-600">
                    {postExcerpt(post.excerpt, post.title) || post.meta?.description}
                  </p>
                ) : null}
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-normal text-neutral-400">
                  {author ? <span>By {author}</span> : null}
                  {post.publishedAt ? <span>{formatPostDate(post.publishedAt)}</span> : null}
                  <span>{getReadingTime(post.content)} min read</span>
                  {categoryDocs?.length ? (
                    categoryDocs.map((category) => (
                      <Link
                        className="font-normal text-neutral-400 transition hover:text-[#a91016]"
                        href={`/category${category.breadcrumbs?.at(-1)?.url || `/${category.slug}`}`}
                        key={category.id}
                      >
                        {category.title}
                      </Link>
                    ))
                  ) : (
                    <span>Gold guide</span>
                  )}
                </div>
              </div>

              <div className="relative aspect-[3/2] min-h-[250px] overflow-hidden rounded-lg bg-[#f4ede5]">
                {image && typeof image !== 'number' ? (
                  <Media
                    fill
                    priority
                    imgClassName="object-contain"
                    resource={image}
                    size="(max-width: 1280px) 100vw, 900px"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#73070b] via-[#b71920] to-[#d79731]">
                    <Gem className="h-24 w-24 text-[#ffd17b]" strokeWidth={1} />
                  </div>
                )}
              </div>

              <div className="pt-5 md:pt-7">
                <BlogRichTextDisclosure>
                  <RichText
                    className="blog-richtext max-w-none"
                    data={post.content}
                    demoteH1
                    enableGutter={false}
                    enableProse={false}
                  />
                </BlogRichTextDisclosure>
              </div>
            </div>

            {relatedPosts.length > 0 ? (
              <section className="mt-14 border-t border-[#ead8c4] pt-10">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c47a20]">
                  Continue reading
                </p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight">Related insights</h2>
                <div className="mt-7">
                  <BlogInsights posts={relatedPosts} />
                </div>
              </section>
            ) : null}
          </main>

          <aside className="xl:sticky xl:top-24 xl:pl-6">
            <Suspense fallback={<div className="h-[640px] bg-[#fff2e5]" />}>
              <BlogValuationForm postId={post.id} userProfile={userProfile} />
            </Suspense>
          </aside>
        </div>
      </div>
    </article>
  )
}

function formatPostDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}
