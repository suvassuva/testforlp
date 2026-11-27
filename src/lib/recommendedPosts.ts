import configPromise from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import type { BlogPost } from '@/components/BlogArchive'

export type RecommendedPost = BlogPost & { id: number }

export const RECOMMENDATION_POOL_SIZE = 30

type SelectRecommendedPostsOptions = {
  count?: number
  excludeIDs?: number[]
  random?: () => number
}

function shuffle<T>(items: T[], random: () => number) {
  const result = [...items]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1))
    ;[result[index], result[target]] = [result[target], result[index]]
  }

  return result
}

function categoryKey(post: RecommendedPost) {
  const category = post.categories?.[0]
  if (typeof category === 'number') return `category:${category}`
  if (category && typeof category === 'object') return `category:${category.id}`
  return `post:${post.id}`
}

export function selectRecommendedPosts(
  posts: RecommendedPost[],
  { count = 3, excludeIDs = [], random = Math.random }: SelectRecommendedPostsOptions = {},
) {
  const excluded = new Set(excludeIDs)
  const eligible = posts.filter((post) => !excluded.has(post.id))
  const shuffled = shuffle(eligible, random)
  const selected: RecommendedPost[] = []
  const usedCategories = new Set<string>()

  for (const post of shuffled) {
    const key = categoryKey(post)
    if (usedCategories.has(key)) continue
    selected.push(post)
    usedCategories.add(key)
    if (selected.length === count) return selected
  }

  for (const post of shuffled) {
    if (selected.some((selectedPost) => selectedPost.id === post.id)) continue
    selected.push(post)
    if (selected.length === count) break
  }

  return selected
}

const getRecommendationPool = unstable_cache(
  async () => {
    const payload = await getPayload({ config: configPromise })
    const result = await payload.find({
      collection: 'posts',
      depth: 1,
      draft: false,
      limit: RECOMMENDATION_POOL_SIZE,
      overrideAccess: false,
      pagination: false,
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

    return result.docs as RecommendedPost[]
  },
  ['recommended-post-pool'],
  { revalidate: 600, tags: ['recommended-posts'] },
)

export async function getRecommendedPosts({
  count = 3,
  excludeIDs = [],
}: {
  count?: number
  excludeIDs?: number[]
} = {}) {
  const posts = await getRecommendationPool()
  return selectRecommendedPosts(posts, { count, excludeIDs })
}
