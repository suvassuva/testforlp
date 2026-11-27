import type { Post } from '@/payload-types'

import { Media } from '@/components/Media'
import { getPostPublicPath } from '@/lib/postCanonicalPath'
import { getReadingTime } from '@/utilities/getReadingTime'
import { formatPublicAuthorName } from '@/utilities/formatPublicAuthorName'
import { ArrowRight, CalendarDays, Clock3, Gem } from 'lucide-react'
import Link from 'next/link'
import { postExcerpt } from '@/utilities/postExcerpt'

export type BlogPost = Pick<
  Post,
  | 'categories'
  | 'content'
  | 'excerpt'
  | 'heroImage'
  | 'meta'
  | 'populatedAuthors'
  | 'publishedAt'
  | 'slug'
  | 'title'
  | 'wordpressAuthorName'
>

export function BlogArchive({
  posts,
  variant = 'default',
}: {
  posts: BlogPost[]
  variant?: 'default' | 'related'
}) {
  if (posts.length === 0) {
    return (
      <div
        className={`${variant === 'related' ? 'rounded-xl' : 'rounded-2xl'} border border-dashed border-[#dfb786] bg-white px-6 py-16 text-center`}
      >
        <Gem className="mx-auto h-10 w-10 text-[#c98a20]" strokeWidth={1.5} />
        <h2 className="mt-4 text-2xl font-bold text-[#8f0d13]">Fresh insights are on the way</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-neutral-500">
          Our experts are preparing practical guides about gold value, purity, and selling safely.
        </p>
      </div>
    )
  }

  return (
    <div
      className={
        variant === 'related'
          ? `grid gap-4 sm:grid-cols-2 ${posts.length >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`
          : 'grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3'
      }
    >
      {posts.map((post) =>
        variant === 'related' ? (
          <RelatedPostCard key={post.slug} post={post} />
        ) : (
          <PostCard key={post.slug} post={post} />
        ),
      )}
    </div>
  )
}

function RelatedPostCard({ post }: { post: BlogPost }) {
  const image = getPostImage(post)

  return (
    <Link className="group block h-full" href={getPostPublicPath(post)}>
      <article className="h-full overflow-hidden rounded-xl bg-white">
        {image && typeof image !== 'number' ? (
          <div className="overflow-hidden rounded-xl">
            <Media
              alt={`${post.title} article featured image`}
              className="block"
              imgClassName="h-auto w-full transition duration-500 group-hover:scale-[1.02]"
              resource={image}
              size="(max-width: 768px) 100vw, 25vw"
            />
          </div>
        ) : (
          <div className="relative block aspect-[1.91/1] overflow-hidden rounded-xl bg-[#8f0d13]">
            <ImageFallback compact />
          </div>
        )}
        <div className="pb-1 pt-3">
          <h3 className="line-clamp-2 text-base font-bold leading-5 text-neutral-900 transition group-hover:text-[#b71920]">
            {post.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-neutral-500">
            {getPostExcerpt(post)}
          </p>
          <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#b71920]">
            Read more <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </span>
        </div>
      </article>
    </Link>
  )
}

function PostCard({ post }: { post: BlogPost }) {
  const image = getPostImage(post)

  return (
    <Link
      className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b71920] focus-visible:ring-offset-2"
      href={getPostPublicPath(post)}
    >
      <article className="flex h-full flex-col overflow-hidden bg-white p-4">
        <div className="relative block aspect-[16/10] overflow-hidden rounded-md bg-[#8f0d13]">
          {image && typeof image !== 'number' ? (
            <Media
              alt={`${post.title} article featured image`}
              fill
              imgClassName="object-cover transition duration-700 group-hover:scale-105"
              resource={image}
              size="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            />
          ) : (
            <ImageFallback compact />
          )}
        </div>
        <div className="flex flex-1 flex-col px-0.5 pb-1 pt-4">
          <h2 className="text-lg font-bold leading-6 text-neutral-950 transition group-hover:text-[#b71920]">
            {post.title}
          </h2>
          <p className="mt-2 line-clamp-3 font-sans text-sm font-normal leading-6 text-neutral-500">
            {getPostExcerpt(post)}
          </p>
          <div className="mt-auto pt-5">
            <PostMeta post={post} compact />
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#b71920]">
              Read more <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </article>
    </Link>
  )
}

function PostMeta({ compact = false, post }: { compact?: boolean; post: BlogPost }) {
  const publishedAt = post.publishedAt || undefined
  const author = formatPublicAuthorName(
    post.populatedAuthors?.find((item) => item.name)?.name || post.wordpressAuthorName,
  )

  return (
    <div
      className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-500 ${compact ? 'mt-0' : 'mt-6'}`}
    >
      {publishedAt ? (
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-neutral-400" />
          {formatPostDate(publishedAt)}
        </span>
      ) : null}
      <span className="inline-flex items-center gap-1.5">
        <Clock3 className="h-3.5 w-3.5 text-neutral-400" />
        {getReadingTime(post.content)} min read
      </span>
      {!compact && author ? <span>By {author}</span> : null}
    </div>
  )
}

function ImageFallback({ compact = false }: { compact?: boolean }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#73070b] via-[#b71920] to-[#d79731]">
      <div
        className={`${compact ? 'h-32 w-32' : 'h-52 w-52'} rounded-full border border-[#ffd17b]/35`}
      />
      <Gem
        className={`absolute ${compact ? 'h-16 w-16' : 'h-24 w-24'} text-[#ffd17b]`}
        strokeWidth={1}
      />
    </div>
  )
}

function getPostImage(post: BlogPost) {
  return post.heroImage || post.meta?.image
}

function getPostExcerpt(post: BlogPost) {
  return (
    postExcerpt(post.excerpt, post.title) ||
    post.meta?.description ||
    'Expert guidance to help you understand gold value and make confident decisions.'
  )
}

function formatPostDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}
