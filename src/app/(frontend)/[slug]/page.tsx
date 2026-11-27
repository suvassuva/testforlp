import type { Metadata } from 'next'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import { draftMode } from 'next/headers'
import { permanentRedirect } from 'next/navigation'
import React, { cache } from 'react'
import { homeStatic } from '@/endpoints/seed/home-static'

import { RenderBlocks } from '@/blocks/RenderBlocks'
import { FAQSectionsForPath } from '@/blocks/FAQ/Component'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { RenderHero } from '@/heros/RenderHero'
import { generateMeta } from '@/utilities/generateMeta'
import { getBuyGoldProductPath } from '@/lib/buyGoldProductPaths'
import { getBuyGoldProduct } from '@/lib/buyGoldProducts'
import { buildBuyGoldProductMetadata } from '@/lib/buyGoldProductSeo'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { queryPostBySlug } from '@/lib/queryPostBySlug'
import { BranchDetailPage, getBranchMetadata, queryBranchBySlug } from '../branches/branchDetail'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { getPostCanonicalURL } from '@/lib/articleStructuredData'
import { getPostPublicPath } from '@/lib/postCanonicalPath'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type Args = {
  params: Promise<{
    slug?: string
  }>
  searchParams: Promise<{
    adgroupid?: string
    contact?: string
    gclid?: string
    keyword?: string
    utm_campaign?: string
    utm_source?: string
    utm_term?: string
  }>
}

export default async function Page({ params: paramsPromise, searchParams }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = 'home' } = await paramsPromise
  const {
    adgroupid = '',
    contact = '',
    gclid = '',
    keyword = '',
    utm_campaign = '',
    utm_source = '',
    utm_term = '',
  } = await searchParams
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const url = '/' + decodedSlug
  let page: RequiredDataFromCollectionSlug<'pages'> | null

  // Most root-level dynamic URLs are blog posts. Resolve those first so an
  // article request does not consume an additional serverless DB connection.
  const post = await queryPostBySlug({ slug: decodedSlug })

  if (post) {
    const trackingParams = new URLSearchParams()
    const valuesToPreserve = {
      adgroupid,
      contact,
      gclid,
      keyword,
      utm_campaign,
      utm_source,
      utm_term,
    }

    Object.entries(valuesToPreserve).forEach(([key, value]) => {
      if (value) trackingParams.set(key, value)
    })

    const query = trackingParams.toString()
    permanentRedirect(`${getPostPublicPath(post)}${query ? `?${query}` : ''}`)
  }

  const product = await getBuyGoldProduct(decodedSlug)

  if (product) {
    permanentRedirect(`${getBuyGoldProductPath(product.slug)}/`)
  }

  page = await queryPageBySlug({
    slug: decodedSlug,
  })

  // Remove this code once your website is seeded
  if (!page && slug === 'home') {
    page = homeStatic
  }

  if (!page) {
    const branch = await queryBranchBySlug({ slug: decodedSlug })

    if (branch) {
      return (
        <>
          <StaticSeoScripts path={`/${decodedSlug}`} />
          <BranchDetailPage
            branch={branch}
            contactStatus={contact}
            tracking={{ adgroupid, gclid, keyword, utm_campaign, utm_source, utm_term }}
          />
        </>
      )
    }
  }

  if (!page) {
    return <PayloadRedirects url={url} />
  }

  const { hero, layout } = page

  return (
    <article className="pt-16 pb-24">
      <StaticSeoScripts path={`/${decodedSlug}`} />
      <PageClient />

      {draft && <LivePreviewListener />}

      <RenderHero {...hero} />
      <RenderBlocks blocks={layout} />
      <FAQSectionsForPath path={`/${decodedSlug}`} />
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = 'home' } = await paramsPromise
  // Decode to support slugs with special characters
  const decodedSlug = decodeURIComponent(slug)
  const post = await queryPostBySlug({ slug: decodedSlug })
  if (post) return generateMeta({ canonicalURL: getPostCanonicalURL(post), doc: post })

  const product = await getBuyGoldProduct(decodedSlug)
  if (product) return buildBuyGoldProductMetadata(product)

  const page = await queryPageBySlug({
    slug: decodedSlug,
  })

  if (!page) {
    const branch = await queryBranchBySlug({ slug: decodedSlug })
    if (branch) return getBranchMetadata(branch)
  }

  const fallback = await generateMeta({ doc: page })
  return page ? buildStaticSeoMetadata(`/${decodedSlug}`, fallback) : fallback
}

const queryPageBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    pagination: false,
    overrideAccess: draft,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
