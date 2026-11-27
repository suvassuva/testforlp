import type { Metadata } from 'next'

import { PublicPostPage } from '@/components/PublicPostPage'
import { queryPostBySlug } from '@/lib/queryPostBySlug'
import { generateMeta } from '@/utilities/generateMeta'
import { getPostCanonicalURL } from '@/lib/articleStructuredData'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type Args = { params: Promise<{ slug?: string }> }

export default async function BlogsPostPage({ params }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await params
  const decodedSlug = decodeURIComponent(slug)
  const post = await queryPostBySlug({ slug: decodedSlug })

  if (!post) notFound()

  return <PublicPostPage draft={draft} post={post} />
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug = '' } = await params
  const post = await queryPostBySlug({ slug: decodeURIComponent(slug) })

  return generateMeta({ canonicalURL: post ? getPostCanonicalURL(post) : undefined, doc: post })
}
