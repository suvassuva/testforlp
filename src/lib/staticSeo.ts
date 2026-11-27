import type { Metadata } from 'next'
import { unstable_cache } from 'next/cache'
import { Pool } from 'pg'

import { getServerSideURL } from '@/utilities/getURL'
import { getDefaultOpenGraphImages } from '@/utilities/mergeOpenGraph'

import { normalizeSeoPath } from './staticSeoRoutes'

export type StaticSeoEntry = {
  bodyScript: string
  canonicalUrl: string
  customMeta: Record<string, string | number | string[]>
  customLinkTags: StaticSeoLinkTag[]
  customMetaTags: StaticSeoMetaTag[]
  articleModifiedTime: string
  articlePublishedTime: string
  description: string
  enabled: boolean
  headScript: string
  id: number
  keywords: string
  label: string
  metaTitle: string
  noArchive: boolean
  noImageIndex: boolean
  noSnippet: boolean
  openGraphDescription: string
  openGraphImage: string
  openGraphImageAlt: string
  openGraphImageHeight: number | null
  openGraphImageType: string
  openGraphImageWidth: number | null
  openGraphLocale: string
  openGraphSiteName: string
  openGraphTitle: string
  openGraphType: string
  openGraphUpdatedTime: string
  path: string
  robotsContent: string
  robotsFollow: boolean
  robotsIndex: boolean
  schemaMarkup: string
  twitterDescription: string
  twitterData1: string
  twitterImage: string
  twitterLabel1: string
  twitterTitle: string
  updatedAt: string
}

export type StaticSeoInput = Omit<StaticSeoEntry, 'id' | 'updatedAt'>

export type StaticSeoMetaTag = {
  content: string
  httpEquiv?: string
  name?: string
  property?: string
}

export type StaticSeoLinkTag = {
  href: string
  rel: string
  as?: string
  crossOrigin?: string
  hrefLang?: string
  media?: string
  sizes?: string
  title?: string
  type?: string
}

type StaticSeoRow = {
  body_script: string | null
  canonical_url: string | null
  custom_link_tags: unknown
  custom_meta: unknown
  custom_meta_tags: unknown
  article_modified_time: string | null
  article_published_time: string | null
  description: string | null
  enabled: boolean
  head_script: string | null
  id: number
  keywords: string | null
  label: string
  meta_title: string | null
  no_archive: boolean
  no_image_index: boolean
  no_snippet: boolean
  open_graph_description: string | null
  open_graph_image: string | null
  open_graph_image_alt: string | null
  open_graph_image_height: number | null
  open_graph_image_type: string | null
  open_graph_image_width: number | null
  open_graph_locale: string | null
  open_graph_site_name: string | null
  open_graph_title: string | null
  open_graph_type: string | null
  open_graph_updated_time: string | null
  path: string
  robots_content: string | null
  robots_follow: boolean
  robots_index: boolean
  schema_markup: string | null
  twitter_description: string | null
  twitter_data1: string | null
  twitter_image: string | null
  twitter_label1: string | null
  twitter_title: string | null
  updated_at: Date | string
}

declare global {
  var atticaStaticSeoPool: Pool | undefined
}

function getPool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured')
  globalThis.atticaStaticSeoPool ??= new Pool({ connectionString: process.env.DATABASE_URL })
  return globalThis.atticaStaticSeoPool
}

function customMetaValue(value: unknown): Record<string, string | number | string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      ([, item]) =>
        typeof item === 'string' ||
        typeof item === 'number' ||
        (Array.isArray(item) && item.every((part) => typeof part === 'string')),
    ),
  ) as Record<string, string | number | string[]>
}

function customMetaTagsValue(value: unknown): StaticSeoMetaTag[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    const tag = item as Record<string, unknown>
    const content = typeof tag.content === 'string' ? tag.content : ''
    const name = typeof tag.name === 'string' ? tag.name : ''
    const property = typeof tag.property === 'string' ? tag.property : ''
    const httpEquiv = typeof tag.httpEquiv === 'string' ? tag.httpEquiv : ''
    if (!content || (!name && !property && !httpEquiv)) return []
    return [
      {
        content,
        ...(httpEquiv ? { httpEquiv } : {}),
        ...(name ? { name } : {}),
        ...(property ? { property } : {}),
      },
    ]
  })
}

function customLinkTagsValue(value: unknown): StaticSeoLinkTag[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    const tag = item as Record<string, unknown>
    const rel = typeof tag.rel === 'string' ? tag.rel : ''
    const href = typeof tag.href === 'string' ? tag.href : ''
    if (!rel || !href) return []
    return [
      {
        href,
        rel,
        ...(typeof tag.as === 'string' ? { as: tag.as } : {}),
        ...(typeof tag.crossOrigin === 'string' ? { crossOrigin: tag.crossOrigin } : {}),
        ...(typeof tag.hrefLang === 'string' ? { hrefLang: tag.hrefLang } : {}),
        ...(typeof tag.media === 'string' ? { media: tag.media } : {}),
        ...(typeof tag.sizes === 'string' ? { sizes: tag.sizes } : {}),
        ...(typeof tag.title === 'string' ? { title: tag.title } : {}),
        ...(typeof tag.type === 'string' ? { type: tag.type } : {}),
      },
    ]
  })
}

function mapRow(row: StaticSeoRow): StaticSeoEntry {
  return {
    bodyScript: row.body_script || '',
    canonicalUrl: row.canonical_url || '',
    articleModifiedTime: row.article_modified_time || '',
    articlePublishedTime: row.article_published_time || '',
    customLinkTags: customLinkTagsValue(row.custom_link_tags),
    customMeta: customMetaValue(row.custom_meta),
    customMetaTags: customMetaTagsValue(row.custom_meta_tags),
    description: row.description || '',
    enabled: row.enabled,
    headScript: row.head_script || '',
    id: row.id,
    keywords: row.keywords || '',
    label: row.label,
    metaTitle: row.meta_title || '',
    noArchive: row.no_archive,
    noImageIndex: row.no_image_index,
    noSnippet: row.no_snippet,
    openGraphDescription: row.open_graph_description || '',
    openGraphImage: row.open_graph_image || '',
    openGraphImageAlt: row.open_graph_image_alt || '',
    openGraphImageHeight: row.open_graph_image_height,
    openGraphImageType: row.open_graph_image_type || '',
    openGraphImageWidth: row.open_graph_image_width,
    openGraphLocale: row.open_graph_locale || '',
    openGraphSiteName: row.open_graph_site_name || '',
    openGraphTitle: row.open_graph_title || '',
    openGraphType: row.open_graph_type || '',
    openGraphUpdatedTime: row.open_graph_updated_time || '',
    path: row.path,
    robotsContent: row.robots_content || '',
    robotsFollow: row.robots_follow,
    robotsIndex: row.robots_index,
    schemaMarkup: row.schema_markup || '',
    twitterDescription: row.twitter_description || '',
    twitterData1: row.twitter_data1 || '',
    twitterImage: row.twitter_image || '',
    twitterLabel1: row.twitter_label1 || '',
    twitterTitle: row.twitter_title || '',
    updatedAt: new Date(row.updated_at).toISOString(),
  }
}

const selectColumns = `
  id, path, label, enabled, meta_title, description, keywords, canonical_url,
  article_published_time, article_modified_time,
  robots_content, robots_index, robots_follow, no_archive, no_snippet, no_image_index,
  open_graph_title, open_graph_description, open_graph_image, open_graph_image_alt,
  open_graph_image_width, open_graph_image_height, open_graph_image_type,
  open_graph_locale, open_graph_type, open_graph_site_name, open_graph_updated_time,
  twitter_title, twitter_description, twitter_image, twitter_label1, twitter_data1,
  custom_meta, custom_meta_tags, custom_link_tags, schema_markup, head_script, body_script, updated_at
`

async function readEntries(paths?: string[]) {
  try {
    const result = paths?.length
      ? await getPool().query<StaticSeoRow>(
          `SELECT ${selectColumns} FROM public.static_seo WHERE path = ANY($1::varchar[])`,
          [paths],
        )
      : await getPool().query<StaticSeoRow>(
          `SELECT ${selectColumns} FROM public.static_seo ORDER BY path`,
        )
    return result.rows.map(mapRow)
  } catch (error) {
    if ((error as { code?: string }).code === '42P01') return []
    throw error
  }
}

const getCachedEntries = unstable_cache(
  async (path: string) => readEntries(path === '*' ? ['*'] : ['*', path]),
  ['static-seo'],
  { revalidate: 300, tags: ['static-seo'] },
)

export async function listStaticSeoEntries() {
  return readEntries()
}

export const getStaticSeoSchemaOverridePaths = unstable_cache(
  async (): Promise<string[]> => {
    try {
      const result = await getPool().query<{ path: string }>(
        `SELECT path FROM public.static_seo
         WHERE enabled = true AND path <> '*' AND BTRIM(COALESCE(schema_markup, '')) <> ''`,
      )
      return result.rows.map(({ path }) => path)
    } catch {
      return []
    }
  },
  ['static-seo-schema-override-paths'],
  { revalidate: 300, tags: ['static-seo'] },
)

export async function getStaticSeoEntry(pathValue: string) {
  const path = normalizeSeoPath(pathValue)
  if (!path) return null
  try {
    const entries = await getCachedEntries(path)
    return entries.find((entry) => entry.path === path && entry.enabled) || null
  } catch {
    return null
  }
}

export async function getResolvedStaticSeo(pathValue: string) {
  const path = normalizeSeoPath(pathValue)
  if (!path) return null
  let entries: StaticSeoEntry[]
  try {
    entries = await getCachedEntries(path)
  } catch {
    // SEO overrides must never make a public page unavailable. The admin API
    // still surfaces database errors, while public routes keep code defaults.
    return null
  }
  const defaults = entries.find((entry) => entry.path === '*' && entry.enabled)
  const page = entries.find((entry) => entry.path === path && entry.enabled)
  if (!defaults && !page) return null

  if (!defaults) return page || null
  if (!page) return defaults

  const merged = { ...defaults, ...page }
  const textFields: Array<keyof StaticSeoEntry> = [
    'bodyScript',
    'articleModifiedTime',
    'articlePublishedTime',
    'canonicalUrl',
    'description',
    'headScript',
    'keywords',
    'metaTitle',
    'openGraphDescription',
    'openGraphImage',
    'openGraphImageAlt',
    'openGraphImageType',
    'openGraphLocale',
    'openGraphSiteName',
    'openGraphTitle',
    'openGraphType',
    'openGraphUpdatedTime',
    'robotsContent',
    'schemaMarkup',
    'twitterData1',
    'twitterDescription',
    'twitterImage',
    'twitterLabel1',
    'twitterTitle',
  ]
  for (const field of textFields) {
    if (!page[field]) (merged as Record<string, unknown>)[field] = defaults[field]
  }
  merged.customMeta = { ...defaults.customMeta, ...page.customMeta }
  merged.customMetaTags = [...defaults.customMetaTags, ...page.customMetaTags]
  merged.customLinkTags = [...defaults.customLinkTags, ...page.customLinkTags]
  return merged
}

function imageArray(seo: StaticSeoEntry) {
  return seo.openGraphImage
    ? [
        {
          alt: seo.openGraphImageAlt || undefined,
          height: seo.openGraphImageHeight || undefined,
          type: seo.openGraphImageType || undefined,
          url: seo.openGraphImage,
          width: seo.openGraphImageWidth || undefined,
        },
      ]
    : undefined
}

/**
 * A page's own URL, used when neither the SEO record nor the page supplies a
 * canonical. Without one, query-string variants of a URL (utm_source, gclid)
 * can be indexed as separate pages.
 */
function selfCanonical(path: string) {
  const origin = getServerSideURL().replace(/\/$/, '')
  if (!path || path === '/' || path === '*') return `${origin}/`
  return `${origin}/${path.replace(/^\/+|\/+$/g, '')}/`
}

export async function buildStaticSeoMetadata(path: string, fallback: Metadata): Promise<Metadata> {
  const seo = await getResolvedStaticSeo(path)
  const fallbackCanonical = fallback.alternates?.canonical
  const resolvedFallbackCanonical =
    typeof fallbackCanonical === 'string' || fallbackCanonical instanceof URL
      ? fallbackCanonical
      : fallbackCanonical?.url

  if (!seo) {
    const fallbackOpenGraph =
      fallback.openGraph && typeof fallback.openGraph === 'object' ? fallback.openGraph : {}
    return {
      ...fallback,
      alternates: {
        ...fallback.alternates,
        canonical: resolvedFallbackCanonical || selfCanonical(path),
      },
      // Next replaces (not merges) a parent's openGraph, so a page that sets its
      // own openGraph without images would otherwise ship no og:image.
      openGraph: {
        ...fallbackOpenGraph,
        images: fallbackOpenGraph.images || getDefaultOpenGraphImages(),
      } as Metadata['openGraph'],
    }
  }

  const title = seo.metaTitle || fallback.title
  const description = seo.description || fallback.description
  const canonical = seo.canonicalUrl || resolvedFallbackCanonical || selfCanonical(path)
  const openGraph =
    fallback.openGraph && typeof fallback.openGraph === 'object' ? fallback.openGraph : {}
  const openGraphRecord = openGraph as Record<string, unknown>
  const twitter = fallback.twitter && typeof fallback.twitter === 'object' ? fallback.twitter : {}

  return {
    ...fallback,
    alternates: { ...fallback.alternates, canonical },
    description,
    keywords: seo.keywords
      ? seo.keywords
          .split(',')
          .map((keyword) => keyword.trim())
          .filter(Boolean)
      : fallback.keywords,
    openGraph: {
      ...openGraph,
      description: seo.openGraphDescription || description || undefined,
      images: imageArray(seo) || openGraph.images || getDefaultOpenGraphImages(),
      locale: seo.openGraphLocale || openGraph.locale,
      modifiedTime:
        seo.articleModifiedTime ||
        seo.openGraphUpdatedTime ||
        (typeof openGraphRecord.modifiedTime === 'string' ? openGraphRecord.modifiedTime : undefined),
      publishedTime:
        seo.articlePublishedTime ||
        (typeof openGraphRecord.publishedTime === 'string'
          ? openGraphRecord.publishedTime
          : undefined),
      siteName: seo.openGraphSiteName || openGraph.siteName,
      title: seo.openGraphTitle || title || undefined,
      type:
        seo.openGraphType ||
        (typeof openGraphRecord.type === 'string' ? openGraphRecord.type : 'website'),
      url: canonical || undefined,
    } as Metadata['openGraph'],
    other: {
      ...fallback.other,
      ...seo.customMeta,
      ...(seo.twitterLabel1 ? { 'twitter:label1': seo.twitterLabel1 } : {}),
      ...(seo.twitterData1 ? { 'twitter:data1': seo.twitterData1 } : {}),
    },
    robots:
      seo.robotsContent ||
      {
        follow: seo.robotsFollow,
        googleBot: {
          follow: seo.robotsFollow,
          index: seo.robotsIndex,
          noarchive: seo.noArchive,
          noimageindex: seo.noImageIndex,
          nosnippet: seo.noSnippet,
        },
        index: seo.robotsIndex,
        noarchive: seo.noArchive,
        noimageindex: seo.noImageIndex,
        nosnippet: seo.noSnippet,
      },
    title,
    twitter: {
      ...twitter,
      card: 'summary_large_image',
      description: seo.twitterDescription || seo.openGraphDescription || description || undefined,
      images: seo.twitterImage
        ? [seo.twitterImage]
        : seo.openGraphImage
          ? [seo.openGraphImage]
          : twitter.images || getDefaultOpenGraphImages().map((image) => image.url),
      title: seo.twitterTitle || seo.openGraphTitle || title || undefined,
    },
  }
}

export async function saveStaticSeoEntry(input: StaticSeoInput) {
  const result = await getPool().query<StaticSeoRow>(
    `INSERT INTO public.static_seo (
      path, label, enabled, meta_title, description, keywords, canonical_url,
      article_published_time, article_modified_time,
      robots_content, robots_index, robots_follow, no_archive, no_snippet, no_image_index,
      open_graph_title, open_graph_description, open_graph_image, open_graph_image_alt,
      open_graph_image_width, open_graph_image_height, open_graph_image_type,
      open_graph_locale, open_graph_type, open_graph_site_name, open_graph_updated_time,
      twitter_title, twitter_description, twitter_image, twitter_label1, twitter_data1,
      custom_meta, custom_meta_tags, custom_link_tags, schema_markup, head_script, body_script, updated_at
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32::jsonb,$33::jsonb,$34::jsonb,$35,$36,$37,NOW()
    ) ON CONFLICT (path) DO UPDATE SET
      label=EXCLUDED.label, enabled=EXCLUDED.enabled, meta_title=EXCLUDED.meta_title,
      description=EXCLUDED.description, keywords=EXCLUDED.keywords,
      canonical_url=EXCLUDED.canonical_url, robots_content=EXCLUDED.robots_content,
      article_published_time=EXCLUDED.article_published_time,
      article_modified_time=EXCLUDED.article_modified_time,
      robots_index=EXCLUDED.robots_index,
      robots_follow=EXCLUDED.robots_follow, no_archive=EXCLUDED.no_archive,
      no_snippet=EXCLUDED.no_snippet, no_image_index=EXCLUDED.no_image_index,
      open_graph_title=EXCLUDED.open_graph_title,
      open_graph_description=EXCLUDED.open_graph_description,
      open_graph_image=EXCLUDED.open_graph_image,
      open_graph_image_alt=EXCLUDED.open_graph_image_alt,
      open_graph_image_width=EXCLUDED.open_graph_image_width,
      open_graph_image_height=EXCLUDED.open_graph_image_height,
      open_graph_image_type=EXCLUDED.open_graph_image_type,
      open_graph_locale=EXCLUDED.open_graph_locale,
      open_graph_type=EXCLUDED.open_graph_type,
      open_graph_site_name=EXCLUDED.open_graph_site_name,
      open_graph_updated_time=EXCLUDED.open_graph_updated_time,
      twitter_title=EXCLUDED.twitter_title,
      twitter_description=EXCLUDED.twitter_description, twitter_image=EXCLUDED.twitter_image,
      twitter_label1=EXCLUDED.twitter_label1, twitter_data1=EXCLUDED.twitter_data1,
      custom_meta=EXCLUDED.custom_meta, custom_meta_tags=EXCLUDED.custom_meta_tags,
      custom_link_tags=EXCLUDED.custom_link_tags, schema_markup=EXCLUDED.schema_markup,
      head_script=EXCLUDED.head_script, body_script=EXCLUDED.body_script, updated_at=NOW()
    RETURNING ${selectColumns}`,
    [
      input.path,
      input.label,
      input.enabled,
      input.metaTitle,
      input.description,
      input.keywords,
      input.canonicalUrl,
      input.articlePublishedTime,
      input.articleModifiedTime,
      input.robotsContent,
      input.robotsIndex,
      input.robotsFollow,
      input.noArchive,
      input.noSnippet,
      input.noImageIndex,
      input.openGraphTitle,
      input.openGraphDescription,
      input.openGraphImage,
      input.openGraphImageAlt,
      input.openGraphImageWidth,
      input.openGraphImageHeight,
      input.openGraphImageType,
      input.openGraphLocale,
      input.openGraphType,
      input.openGraphSiteName,
      input.openGraphUpdatedTime,
      input.twitterTitle,
      input.twitterDescription,
      input.twitterImage,
      input.twitterLabel1,
      input.twitterData1,
      JSON.stringify(input.customMeta),
      JSON.stringify(input.customMetaTags),
      JSON.stringify(input.customLinkTags),
      input.schemaMarkup,
      input.headScript,
      input.bodyScript,
    ],
  )
  return mapRow(result.rows[0])
}

export async function deleteStaticSeoEntry(id: number) {
  await getPool().query('DELETE FROM public.static_seo WHERE id = $1', [id])
}
