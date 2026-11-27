import type { Post } from '@/payload-types'

import { Media } from '@/components/Media'
import { formatAuthors } from '@/utilities/formatAuthors'
import { formatPublicAuthorName } from '@/utilities/formatPublicAuthorName'
import { getReadingTime } from '@/utilities/getReadingTime'
import { CalendarDays, ChevronRight, Clock3, Gem, UserRound } from 'lucide-react'
import Link from 'next/link'
import { postExcerpt } from '@/utilities/postExcerpt'

export function PostHero({ post }: { post: Post }) {
  const { categories, content, excerpt, heroImage, meta, populatedAuthors, publishedAt, title } =
    post
  const image = heroImage || meta?.image
  const author = populatedAuthors?.length
    ? formatAuthors(populatedAuthors)
    : formatPublicAuthorName(post.wordpressAuthorName)
  const categoryNames = categories
    ?.filter((category) => typeof category === 'object' && category !== null)
    .map((category) => category.title)
    .filter(Boolean)

  return (
    <header className="bg-[#fffaf5]">
      <div className="relative isolate overflow-hidden bg-[#b71920] pb-36 pt-32 text-white md:pb-48 md:pt-36">
        <div className="absolute left-[8%] top-28 h-48 w-48 rounded-full border border-[#ffd17b]/20" />
        <div className="absolute left-[11%] top-36 h-32 w-32 rounded-full border border-[#ffd17b]/20" />
        <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-[#8e0b10]/45" />

        <div className="container relative">
          <nav
            className="flex flex-wrap items-center gap-2 text-xs text-red-100/75"
            aria-label="Breadcrumb"
          >
            <Link className="transition hover:text-white" href="/">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link className="transition hover:text-white" href="/blogs">
              Insights
            </Link>
          </nav>

          <div className="mt-8 flex flex-wrap gap-2">
            {categoryNames?.length ? (
              categoryNames.map((category) => (
                <span
                  className="rounded-full border border-[#ffd17b]/45 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffd17b]"
                  key={category}
                >
                  {category}
                </span>
              ))
            ) : (
              <span className="rounded-full border border-[#ffd17b]/45 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffd17b]">
                Gold guide
              </span>
            )}
          </div>

          <h1 className="mt-6 max-w-5xl font-[family-name:var(--font-cormorant-garamond)] text-5xl font-semibold leading-[0.96] tracking-tight md:text-7xl">
            {title}
          </h1>

          {(excerpt || meta?.description) && (
            <p className="mt-6 max-w-3xl text-base leading-8 text-red-100 md:text-lg">
              {postExcerpt(excerpt, title) || meta?.description}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-red-100/80">
            {author ? (
              <span className="inline-flex items-center gap-2">
                <UserRound className="h-4 w-4 text-[#ffd17b]" /> By {author}
              </span>
            ) : null}
            {publishedAt ? (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#ffd17b]" /> {formatPostDate(publishedAt)}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-2">
              <Clock3 className="h-4 w-4 text-[#ffd17b]" /> {getReadingTime(content)} min read
            </span>
          </div>
        </div>
      </div>

      <div className="container relative -mt-24 md:-mt-32">
        <div className="relative aspect-[16/8] overflow-hidden rounded-2xl border-4 border-white bg-[#8f0d13] shadow-[0_24px_70px_rgba(80,17,8,.22)] md:aspect-[16/7]">
          {image && typeof image !== 'number' ? (
            <Media
              fill
              priority
              imgClassName="object-cover"
              resource={image}
              size="(max-width: 1280px) 100vw, 1280px"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#73070b] via-[#b71920] to-[#d79731]">
              <div className="h-56 w-56 rounded-full border border-[#ffd17b]/35 md:h-80 md:w-80" />
              <Gem className="absolute h-24 w-24 text-[#ffd17b] md:h-32 md:w-32" strokeWidth={1} />
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

function formatPostDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))
}
