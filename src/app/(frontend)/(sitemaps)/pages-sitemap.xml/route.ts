import { getServerSideSitemap } from 'next-sitemap'
import { getPayload } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'

import { listStaticSeoEntries } from '@/lib/staticSeo'
import { STATIC_SEO_ROUTES } from '@/lib/staticSeoRoutes'
import { SERVICE_PAGE_PATHS } from '@/lib/servicePagePaths'
import { getActiveBranchSitemapPaths } from '@/lib/branchSitemap'
import { getBuyGoldProductPath } from '@/lib/buyGoldProductSeo'
import { getBuyGoldProducts } from '@/lib/buyGoldProducts'
import { getServerSideURL } from '@/utilities/getURL'

// Ad campaign landing pages stay out of the sitemap on purpose.
const excludedStaticPaths = new Set(['*', '/ads', '/lp'])

const getPagesSitemap = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const SITE_URL = getServerSideURL()

    const [results, categories, products, branchPaths] = await Promise.all([
      payload.find({
        collection: 'pages',
        overrideAccess: false,
        draft: false,
        depth: 0,
        limit: 1000,
        pagination: false,
        where: {
          _status: {
            equals: 'published',
          },
        },
        select: {
          slug: true,
          updatedAt: true,
        },
      }),
      payload.find({
        collection: 'categories',
        depth: 0,
        limit: 100,
        overrideAccess: false,
        pagination: false,
        select: { breadcrumbs: true, updatedAt: true },
      }),
      getBuyGoldProducts(),
      getActiveBranchSitemapPaths(),
    ])

    // Leave lastmod out when a URL has no real modification date. Stamping every
    // URL with "now" teaches crawlers to ignore lastmod for the whole site.
    const dateFallback = undefined

    let seoEntries: Awaited<ReturnType<typeof listStaticSeoEntries>> = []
    try {
      seoEntries = await listStaticSeoEntries()
    } catch {
      // Sitemap generation must not fail when SEO overrides are unavailable.
    }
    const seoByPath = new Map(
      seoEntries.filter((entry) => entry.enabled).map((entry) => [entry.path, entry]),
    )

    const staticSitemap = STATIC_SEO_ROUTES.filter(
      ({ path }) => !excludedStaticPaths.has(path) && seoByPath.get(path)?.robotsIndex !== false,
    ).map(({ path }) => ({
      loc: path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}/`,
      lastmod: seoByPath.get(path)?.updatedAt || dateFallback,
    }))

    const defaultSitemap = [
      ...staticSitemap,
      {
        loc: `${SITE_URL}/blogs/`,
        lastmod: dateFallback,
      },
    ]

    const serviceSitemap = SERVICE_PAGE_PATHS.filter(
      (path) => seoByPath.get(path)?.robotsIndex !== false,
    ).map((path) => ({
      loc: `${SITE_URL}${path}/`,
      lastmod: seoByPath.get(path)?.updatedAt || dateFallback,
    }))

    const sitemap = results.docs
      ? results.docs
          .filter((page) => Boolean(page?.slug))
          .map((page) => {
            return {
              loc: page?.slug === 'home' ? `${SITE_URL}/` : `${SITE_URL}/${page?.slug}/`,
              lastmod: page.updatedAt || dateFallback,
            }
          })
      : []

    const categorySitemap = categories.docs.flatMap((category) => {
      const path = category.breadcrumbs?.at(-1)?.url
      return path
        ? [{ loc: `${SITE_URL}/category${path}/`, lastmod: category.updatedAt || dateFallback }]
        : []
    })

    const productSitemap = products
      .filter(
        (product) => seoByPath.get(getBuyGoldProductPath(product.slug))?.robotsIndex !== false,
      )
      .map((product) => ({
        loc: `${SITE_URL}${getBuyGoldProductPath(product.slug)}/`,
        // Product timestamps come from a PostgreSQL `timestamp without time zone` column.
        // Use its date portion so the sitemap always emits a valid W3C date.
        lastmod: product.updatedAt?.slice(0, 10) || dateFallback,
      }))

    const branchSitemap = branchPaths
      .filter((path) => seoByPath.get(path)?.robotsIndex !== false)
      .map((path) => ({
        loc: `${SITE_URL}${path}/`,
        lastmod: seoByPath.get(path)?.updatedAt || dateFallback,
      }))

    const seen = new Set<string>()
    return [
      ...defaultSitemap,
      ...serviceSitemap,
      ...sitemap,
      ...categorySitemap,
      ...productSitemap,
      ...branchSitemap,
    ].filter(({ loc }) => {
      if (seen.has(loc)) return false
      seen.add(loc)
      return true
    })
  },
  ['pages-sitemap'],
  {
    // Branch rows live in the raw `branches` table (not Payload), so no mutation
    // hook revalidates this cache. Re-generate hourly so newly activated branch
    // city/detail URLs appear without a deploy or manual cache purge.
    revalidate: 3600,
    tags: ['pages-sitemap', 'static-seo'],
  },
)

export const revalidate = 3600

export async function GET() {
  const sitemap = await getPagesSitemap()

  return getServerSideSitemap(sitemap)
}
