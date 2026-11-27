import type { Metadata } from 'next'

import { BranchStructuredData } from '@/components/BranchStructuredData'
import { getBranchDetailPath } from '@/lib/branchSlug'
import { getUserFormProfile } from '@/lib/userFormProfile'
import {
  DEFAULT_BRANCH_FAQ_TEMPLATE,
  getBranchFAQTemplate,
  getFAQSetsForPath,
  type ResolvedFAQSet,
} from '@/lib/faqSets'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { Pool } from 'pg'
import { cache } from 'react'

import type { BranchMapLocation } from '../contact-us/ActiveBranchesMap'
import { BranchDetailView } from './BranchDetailView'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export type BranchDetail = {
  id: number
  branch_id: string
  image: string
  branch_slug: string
  addressline: string
  area: string
  city: string
  state: string
  pincode: string
  branch_name: string | null
  timings: string | null
  latitude: string | null
  longitude: string | null
  url: string | null
  meta_title: string | null
  meta_keyword: string | null
  meta_description: string | null
}

const branchSelect = `SELECT
  id,
  COALESCE(branch_id, '') AS branch_id,
  COALESCE(image, lower(trim(branch_id::text)) || '.webp') AS image,
  COALESCE(branch_slug, '') AS branch_slug,
  addressline,
  area,
  city,
  state,
  pincode,
  branch_name,
  timings,
  latitude,
  longitude,
  url,
  COALESCE("meta-title", '') AS meta_title,
  COALESCE("meta-keyword", '') AS meta_keyword,
  COALESCE("meta-description", '') AS meta_description
FROM branches`

export const queryBranchBySlug = cache(async ({ slug }: { slug: string }) => {
  const result = await pool.query<BranchDetail>(
    `${branchSelect}
     WHERE status = 1 AND branch_slug = $1
     ORDER BY id ASC
     LIMIT 1`,
    [slug],
  )

  return result.rows[0] || null
})

export const queryBranchByStateAndBuyerSlug = cache(
  async ({ branchSlug, state }: { branchSlug: string; state: string }) => {
    const result = await pool.query<BranchDetail>(
      `${branchSelect}
       WHERE status = 1
         AND lower(regexp_replace(state, '[^a-zA-Z0-9]+', '-', 'g')) = $1
         AND (
           'best-gold-buyers-in-' ||
           trim(both '-' from lower(regexp_replace(COALESCE(NULLIF(branch_name, ''), area), '[^a-zA-Z0-9]+', '-', 'g')))
         ) = $2
       ORDER BY id ASC
       LIMIT 1`,
      [state, branchSlug],
    )

    return result.rows[0] || null
  },
)

export function getBranchDetailHref(branch: {
  area: string
  branch_name: string | null
  state: string
}) {
  return getBranchDetailPath(branch)
}

const getActiveBranchLocations = cache(async (): Promise<BranchMapLocation[]> => {
  const result = await pool.query<{
    address: string
    area: string
    branch_id: string
    branch_name: string
    city: string
    latitude: string
    longitude: string
    map_url: string
    name: string
    state: string
  }>(
    `SELECT
       branch_id,
       COALESCE(branch_name, '') AS branch_name,
       COALESCE(area, '') AS area,
       COALESCE(NULLIF(branch_name, ''), area, branch_id) AS name,
       CONCAT_WS(', ', NULLIF(addressline, ''), NULLIF(area, ''), NULLIF(city, ''), NULLIF(state, ''), NULLIF(pincode, '')) AS address,
       COALESCE(city, '') AS city,
       COALESCE(state, '') AS state,
       latitude,
       longitude,
       COALESCE(url, '') AS map_url
     FROM branches
     WHERE status = 1
       AND latitude IS NOT NULL
       AND latitude <> ''
       AND longitude IS NOT NULL
       AND longitude <> ''
     ORDER BY branch_id ASC`,
  )

  return result.rows
    .map((location) => ({
      address: location.address,
      branchId: location.branch_id,
      city: location.city,
      href: getBranchDetailHref({
        area: location.area,
        branch_name: location.branch_name,
        state: location.state,
      }),
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
      mapUrl: location.map_url,
      name: location.name,
      state: location.state,
    }))
    .filter((location) => Number.isFinite(location.latitude) && Number.isFinite(location.longitude))
})

const getExportedBranchImageManifest = cache(async () => {
  try {
    const manifestPath = path.join(process.cwd(), 'public', 'images', 'branches', 'manifest.json')
    return JSON.parse(await readFile(manifestPath, 'utf8')) as Record<string, { image?: unknown }>
  } catch {
    return {} as Record<string, { image?: unknown }>
  }
})

export async function getExportedBranchImage(branchId: string): Promise<string | null> {
  const manifest = await getExportedBranchImageManifest()
  const manifestEntry =
    manifest[branchId] ||
    manifest[branchId.toUpperCase()] ||
    manifest[branchId.toLowerCase()] ||
    Object.entries(manifest).find(([key]) => key.toLowerCase() === branchId.toLowerCase())?.[1]
  const image = manifestEntry?.image

  if (typeof image !== 'string' || !image.startsWith('/images/branches/')) {
    return null
  }

  try {
    const imagePath = path.join(process.cwd(), 'public', image)
    const imageStat = await stat(imagePath)
    return `${image}?v=${Math.trunc(imageStat.mtimeMs)}`
  } catch {
    return image
  }
}

export async function getBranchImageUrl(
  branchId: string,
  imageFilename?: string | null,
): Promise<string | null> {
  const filename = imageFilename?.trim() || `${branchId.trim().toLowerCase()}.webp`

  if (!filename || path.basename(filename) !== filename) {
    return getExportedBranchImage(branchId)
  }

  try {
    const imagePath = path.join(process.cwd(), 'public', 'images', 'branches', filename)
    const imageStat = await stat(imagePath)
    const branchImageKey = filename.toLowerCase().endsWith('.webp')
      ? filename.slice(0, -'.webp'.length)
      : filename

    return `/api/branch-images/${encodeURIComponent(branchImageKey)}?v=${Math.trunc(imageStat.mtimeMs)}`
  } catch {
    return getExportedBranchImage(branchId)
  }
}

export function getBranchMetadata(branch: BranchDetail): Metadata {
  const branchTitle = getBranchTitle(branch)
  const title = branch.meta_title || `${branchTitle} | Attica Gold Company`
  const description = getBranchDescription(branch)
  const keywords = branch.meta_keyword
    ?.split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean)

  return {
    title,
    keywords: keywords?.length ? keywords : undefined,
    description,
    openGraph: mergeOpenGraph({
      description,
      title,
      url: getBranchDetailHref(branch),
    }),
    twitter: {
      card: 'summary_large_image',
      description,
      title,
    },
  }
}

export function getBranchTitle(branch: BranchDetail) {
  return branch.branch_name || `${branch.area} Branch`
}

export function getBranchDescription(branch: BranchDetail) {
  return (
    branch.meta_description ||
    `Visit Attica Gold Company ${getBranchTitle(branch)} at ${branch.area}, ${branch.city}.`
  )
}

export type EnquiryTracking = {
  adgroupid?: string
  gclid?: string
  keyword?: string
  utm_campaign?: string
  utm_source?: string
  utm_term?: string
}

export async function BranchDetailPage({
  branch,
  contactStatus = '',
  tracking = {},
}: {
  branch: BranchDetail
  contactStatus?: string
  tracking?: EnquiryTracking
}) {
  const branchHref = getBranchDetailHref(branch)
  const [
    activeBranchLocations,
    branchFAQOverrides,
    branchFAQTemplate,
    exportedBranchImage,
    userProfile,
  ] = await Promise.all([
    getActiveBranchLocations(),
    getFAQSetsForPath(branchHref).catch(() => []),
    getBranchFAQTemplate().catch(() => null),
    getBranchImageUrl(branch.branch_id, branch.image),
    getUserFormProfile(),
  ])

  return (
    <>
      <BranchStructuredData branch={branch} />
      <BranchDetailView
        activeBranchLocations={activeBranchLocations}
        branch={branch}
        branchFAQSet={
          branchFAQOverrides[0] ||
          branchFAQTemplate ||
          ({ ...DEFAULT_BRANCH_FAQ_TEMPLATE, id: 'default-branch-faqs' } satisfies ResolvedFAQSet)
        }
        branchHref={branchHref}
        contactStatus={contactStatus}
        exportedBranchImage={exportedBranchImage}
        tracking={tracking}
        userProfile={userProfile}
      />
    </>
  )
}
