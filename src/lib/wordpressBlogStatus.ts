import { Pool, type PoolClient } from 'pg'

import type { BlogSheetData, BlogSheetPost } from './blogSheet'

export type WebsiteMatchStatus =
  | 'ambiguous'
  | 'draft'
  | 'error'
  | 'not_found'
  | 'published'
  | 'unchecked'

export type WordPressStatusRecord = {
  blogNumber: number
  confidence: number | null
  lastCheckedAt: string | null
  lastError: string | null
  matchMethod: string | null
  normalizedSlug: string
  status: WebsiteMatchStatus
  wordpressLink: string | null
  wordpressPostId: number | null
  wordpressSlug: string | null
  wordpressStatus: string | null
  wordpressType: string | null
}

type WordPressItem = {
  id: number
  link: string
  modified: string
  slug: string
  status: string
  title?: { rendered?: string }
  type: string
}

type MatchResult = {
  confidence: number | null
  lastError: string | null
  matchMethod: string
  status: WebsiteMatchStatus
  wordpress: WordPressItem | null
}

declare global {
  var atticaWordPressStatusPool: Pool | undefined
}

const genericTitleWords = new Set([
  'a',
  'an',
  'and',
  'at',
  'best',
  'for',
  'gold',
  'guide',
  'in',
  'india',
  'is',
  'live',
  'of',
  'on',
  'or',
  'price',
  'rate',
  'resale',
  'selling',
  'the',
  'to',
  'today',
  'value',
  'what',
  'when',
  'why',
  'with',
  'your',
])

function pool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured.')
  globalThis.atticaWordPressStatusPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
  })
  return globalThis.atticaWordPressStatusPool
}

async function ensureTable(client: Pool | PoolClient = pool()) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.blog_wordpress_status (
      source_key varchar PRIMARY KEY,
      spreadsheet_id varchar NOT NULL,
      sheet_gid bigint NOT NULL,
      blog_number integer NOT NULL,
      sheet_title varchar,
      sheet_slug varchar,
      normalized_slug varchar,
      wordpress_post_id bigint,
      wordpress_type varchar,
      wordpress_slug varchar,
      wordpress_link text,
      wordpress_status varchar,
      match_status varchar NOT NULL DEFAULT 'unchecked',
      match_method varchar,
      confidence numeric(5, 4),
      last_checked_at timestamptz,
      last_error text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE UNIQUE INDEX IF NOT EXISTS blog_wordpress_status_source_idx
      ON public.blog_wordpress_status (spreadsheet_id, sheet_gid, blog_number);
    CREATE INDEX IF NOT EXISTS blog_wordpress_status_match_idx
      ON public.blog_wordpress_status (match_status);
  `)
}

export function normalizeWordPressSlug(value: string) {
  let slug = value.trim()

  try {
    if (/^https?:\/\//i.test(slug)) slug = new URL(slug).pathname
  } catch {
    slug = ''
  }

  return (
    slug
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean)
      .at(-1)
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || ''
  )
}

function sourceKey(data: BlogSheetData, post: BlogSheetPost) {
  return `${data.spreadsheetId}:${data.sheetGid}:${post.blogNumber}`
}

function wordpressConfiguration() {
  const baseURL = process.env.WORDPRESS_BASE_URL?.trim().replace(/\/$/, '')
  const username = process.env.WORDPRESS_USERNAME?.trim()
  const password = process.env.WORDPRESS_APPLICATION_PASSWORD?.replace(/\s+/g, '')

  if (!baseURL || !username || !password) {
    throw new Error('WordPress API credentials are not configured.')
  }

  return {
    authorization: `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`,
    baseURL,
  }
}

async function fetchWordPressItems() {
  const { authorization, baseURL } = wordpressConfiguration()
  const items: WordPressItem[] = []

  for (const resource of ['posts', 'pages']) {
    let page = 1
    let totalPages = 1

    do {
      const url = new URL(`${baseURL}/wp-json/wp/v2/${resource}`)
      url.searchParams.set('page', String(page))
      url.searchParams.set('per_page', '100')
      url.searchParams.set('status', 'any')
      url.searchParams.set('context', 'edit')
      url.searchParams.set('_fields', 'id,slug,status,link,type,modified,title')
      const response = await fetch(url, {
        cache: 'no-store',
        headers: { Accept: 'application/json', Authorization: authorization },
        signal: AbortSignal.timeout(45_000),
      })

      if (!response.ok) {
        throw new Error(`WordPress ${resource} lookup failed (HTTP ${response.status}).`)
      }

      items.push(...((await response.json()) as WordPressItem[]))
      totalPages = Number(response.headers.get('x-wp-totalpages') || 1)
      page += 1
    } while (page <= totalPages)
  }

  return items
}

function decodeTitle(value: string) {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;|&#039;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

function titleTokens(value: string) {
  return new Set(
    decodeTitle(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .split(/\s+/)
      .filter((token) => token.length > 1 && !genericTitleWords.has(token)),
  )
}

export function titleMatchConfidence(sheetTitle: string, wordpressTitle: string) {
  const sheetTokens = titleTokens(sheetTitle)
  const wordpressTokens = titleTokens(wordpressTitle)
  if (!sheetTokens.size || !wordpressTokens.size) return 0

  const shared = [...sheetTokens].filter((token) => wordpressTokens.has(token)).length
  const coverage = shared / Math.min(sheetTokens.size, wordpressTokens.size)
  const union = new Set([...sheetTokens, ...wordpressTokens]).size
  const jaccard = union ? shared / union : 0

  return Number((coverage * 0.7 + jaccard * 0.3).toFixed(4))
}

function chooseExactMatch(post: BlogSheetPost, matches: WordPressItem[]) {
  if (matches.length <= 1) return matches[0] || null

  const sourcePath = `${post.slug} ${post.canonical}`.toLowerCase()
  const wantsPage = sourcePath.includes('/services/')

  return (
    matches.find((item) => wantsPage && item.type === 'page') ||
    matches.find((item) => !wantsPage && item.type === 'post') ||
    matches.find((item) => item.status === 'publish') ||
    matches[0]
  )
}

function statusFromWordPress(item: WordPressItem): WebsiteMatchStatus {
  return item.status === 'publish' ? 'published' : 'draft'
}

async function redirectedMatch(
  post: BlogSheetPost,
  bySlug: Map<string, WordPressItem[]>,
  baseURL: string,
): Promise<MatchResult> {
  const slug = normalizeWordPressSlug(post.slug || post.canonical)
  const candidates = [
    post.canonical,
    post.slug,
    `${baseURL}/${slug}/`,
  ]
    .filter(Boolean)
    .map((value) =>
      /^https?:\/\//i.test(value) ? value : `${baseURL}/${value.replace(/^\/+/, '')}`,
    )

  for (const candidate of [...new Set(candidates)]) {
    try {
      const response = await fetch(candidate, {
        cache: 'no-store',
        method: 'HEAD',
        redirect: 'follow',
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) continue

      const finalSlug = normalizeWordPressSlug(response.url)
      const wordpress = chooseExactMatch(post, bySlug.get(finalSlug) || [])
      if (!wordpress) continue

      const confidence = titleMatchConfidence(post.title, wordpress.title?.rendered || '')
      if (confidence >= 0.5) {
        return {
          confidence,
          lastError: null,
          matchMethod: 'verified_redirect',
          status: statusFromWordPress(wordpress),
          wordpress,
        }
      }

      return {
        confidence,
        lastError: `Redirect target title did not safely match: ${decodeTitle(wordpress.title?.rendered || '')}`,
        matchMethod: 'ambiguous_redirect',
        status: 'ambiguous',
        wordpress,
      }
    } catch {
      // Try the next candidate. A failed candidate is not a refresh-wide error.
    }
  }

  return {
    confidence: null,
    lastError: null,
    matchMethod: 'not_found',
    status: 'not_found',
    wordpress: null,
  }
}

export async function refreshWordPressStatuses(data: BlogSheetData) {
  const items = await fetchWordPressItems()
  const { baseURL } = wordpressConfiguration()
  const bySlug = new Map<string, WordPressItem[]>()

  for (const item of items) {
    const slug = normalizeWordPressSlug(item.slug)
    bySlug.set(slug, [...(bySlug.get(slug) || []), item])
  }

  const results = new Map<number, MatchResult>()
  const unmatched: BlogSheetPost[] = []

  for (const post of data.posts) {
    const exact = chooseExactMatch(post, bySlug.get(normalizeWordPressSlug(post.slug || post.canonical)) || [])

    if (exact) {
      results.set(post.blogNumber, {
        confidence: 1,
        lastError: null,
        matchMethod: 'exact_slug',
        status: statusFromWordPress(exact),
        wordpress: exact,
      })
    } else {
      unmatched.push(post)
    }
  }

  let cursor = 0
  async function redirectWorker() {
    while (cursor < unmatched.length) {
      const post = unmatched[cursor++]
      results.set(post.blogNumber, await redirectedMatch(post, bySlug, baseURL))
    }
  }
  await Promise.all(Array.from({ length: 10 }, redirectWorker))

  const client = await pool().connect()
  const checkedAt = new Date()

  try {
    await ensureTable(client)
    await client.query('BEGIN')

    for (const post of data.posts) {
      const result = results.get(post.blogNumber)
      if (!result) continue
      const wordpress = result.wordpress

      await client.query(
        `INSERT INTO public.blog_wordpress_status (
          source_key, spreadsheet_id, sheet_gid, blog_number, sheet_title, sheet_slug,
          normalized_slug, wordpress_post_id, wordpress_type, wordpress_slug,
          wordpress_link, wordpress_status, match_status, match_method, confidence,
          last_checked_at, last_error, updated_at
        ) VALUES (
          $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,now()
        )
        ON CONFLICT (source_key) DO UPDATE SET
          sheet_title = EXCLUDED.sheet_title,
          sheet_slug = EXCLUDED.sheet_slug,
          normalized_slug = EXCLUDED.normalized_slug,
          wordpress_post_id = EXCLUDED.wordpress_post_id,
          wordpress_type = EXCLUDED.wordpress_type,
          wordpress_slug = EXCLUDED.wordpress_slug,
          wordpress_link = EXCLUDED.wordpress_link,
          wordpress_status = EXCLUDED.wordpress_status,
          match_status = EXCLUDED.match_status,
          match_method = EXCLUDED.match_method,
          confidence = EXCLUDED.confidence,
          last_checked_at = EXCLUDED.last_checked_at,
          last_error = EXCLUDED.last_error,
          updated_at = now()`,
        [
          sourceKey(data, post),
          data.spreadsheetId,
          data.sheetGid,
          post.blogNumber,
          post.title,
          post.slug,
          normalizeWordPressSlug(post.slug || post.canonical),
          wordpress?.id || null,
          wordpress?.type || null,
          wordpress?.slug || null,
          wordpress?.link || null,
          wordpress?.status || null,
          result.status,
          result.matchMethod,
          result.confidence,
          checkedAt,
          result.lastError,
        ],
      )
    }

    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }

  return {
    ambiguous: [...results.values()].filter((item) => item.status === 'ambiguous').length,
    checked: results.size,
    draft: [...results.values()].filter((item) => item.status === 'draft').length,
    lastCheckedAt: checkedAt.toISOString(),
    notFound: [...results.values()].filter((item) => item.status === 'not_found').length,
    published: [...results.values()].filter((item) => item.status === 'published').length,
    wordpressItems: items.length,
  }
}

export async function getCachedWordPressStatuses(data: BlogSheetData) {
  await ensureTable()
  const result = await pool().query<{
    blog_number: number
    confidence: string | null
    last_checked_at: Date | null
    last_error: string | null
    match_method: string | null
    match_status: WebsiteMatchStatus
    normalized_slug: string
    wordpress_link: string | null
    wordpress_post_id: string | null
    wordpress_slug: string | null
    wordpress_status: string | null
    wordpress_type: string | null
  }>(
    `SELECT blog_number, confidence, last_checked_at, last_error, match_method,
      match_status, normalized_slug, wordpress_link, wordpress_post_id,
      wordpress_slug, wordpress_status, wordpress_type
     FROM public.blog_wordpress_status
     WHERE spreadsheet_id = $1 AND sheet_gid = $2`,
    [data.spreadsheetId, data.sheetGid],
  )

  return new Map<number, WordPressStatusRecord>(
    result.rows.map((row) => [
      row.blog_number,
      {
        blogNumber: row.blog_number,
        confidence: row.confidence === null ? null : Number(row.confidence),
        lastCheckedAt: row.last_checked_at?.toISOString() || null,
        lastError: row.last_error,
        matchMethod: row.match_method,
        normalizedSlug: row.normalized_slug,
        status: row.match_status,
        wordpressLink: row.wordpress_link,
        wordpressPostId: row.wordpress_post_id ? Number(row.wordpress_post_id) : null,
        wordpressSlug: row.wordpress_slug,
        wordpressStatus: row.wordpress_status,
        wordpressType: row.wordpress_type,
      },
    ]),
  )
}

