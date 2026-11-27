import {
  BlockquoteFeature,
  BoldFeature,
  convertHTMLToLexical,
  editorConfigFactory,
  HeadingFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  StrikethroughFeature,
  UnderlineFeature,
  UnorderedListFeature,
} from '@payloadcms/richtext-lexical'
import {
  convertLexicalToHTML,
  type HTMLConvertersFunction,
} from '@payloadcms/richtext-lexical/html'
import configPromise from '@payload-config'
import { JSDOM } from 'jsdom'
import type { SerializedEditorState } from 'lexical'
import { getPayload, type Payload } from 'payload'

import { BLOG_CONTENT_HEADING_SIZES } from './blogHeadings'
import { getBlogSheetData, type BlogSheetPost } from './blogSheet'
import { normalizeConfiguredPostCanonical } from './postCanonicalPath'
import { getCurrentBuyingGoldRates } from './buyingGoldRates'
import { formatRateForDisplay } from './formatGoldRate'
import { isGoldRatePlaceholderText, STALE_IBJA_RATE_LINE } from './goldRatePlaceholders'
import type { GoldRates } from './goldRates'
import { getCachedWordPressStatuses, type WebsiteMatchStatus } from './wordpressBlogStatus'
import type { Media } from '@/payload-types'

export type CmsPostState = {
  cmsPostId: number | string
  cmsStatus: 'draft' | 'published'
  cmsTitle: string
}

export type ReviewableBlogPost = BlogSheetPost & {
  cmsPostId: number | string | null
  cmsStatus: 'draft' | 'published' | null
  cmsTitle: string
  published: boolean
  websiteLastCheckedAt: string | null
  websiteMatchConfidence: number | null
  websiteMatchMethod: string | null
  websiteStatus: WebsiteMatchStatus
  wordpressLink: string | null
  wordpressPostId: number | null
  wordpressSlug: string | null
}

export type PublishBlogInput = {
  canonical: string
  content: string
  excerpt: string
  focusKeywords: string
  faqSetIds: number[]
  heroImageId: number | null
  imageAlt?: string
  metaDescription: string
  metaTitle: string
  schemaMarkupNotes: string
  sourceId: string
  status: 'draft' | 'published'
  title: string
  slug: string
}

export class DuplicateBlogSlugError extends Error {
  post: { id: number | string; slug: string; status: 'draft' | 'published'; title: string }

  constructor(post: DuplicateBlogSlugError['post']) {
    super(`A post already uses the slug “${post.slug}”.`)
    this.name = 'DuplicateBlogSlugError'
    this.post = post
  }
}

export type BlogMediaUploadInput = {
  alt: string
  caption: string
  description: string
  file: File
  title?: string
}

export type InternalLinkSuggestion = {
  context: string
  title: string
  url: string
}

const ARTICLE_CACHE_TTL_MS = 5 * 60 * 1000
const SOURCE_CACHE_TTL_MS = 5 * 60 * 1000
const articleCache = new Map<
  string,
  {
    expiresAt: number
    promise: Promise<{
      html: string
      references: ReturnType<typeof extractGoogleDocumentReferences>
    }>
  }
>()
let sourceCache = {
  expiresAt: 0,
  posts: new Map<string, ReviewableBlogPost>(),
}

export function cleanSlug(value: string) {
  let result = value.trim()

  try {
    if (/^https?:\/\//i.test(result)) {
      result = new URL(result).pathname
    }
  } catch {
    result = ''
  }

  return (
    result
      .replace(/^\/+|\/+$/g, '')
      .split('/')
      .filter(Boolean)
      .at(-1)
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || ''
  )
}

export function plainTextFromHTML(html: string) {
  return (
    new JSDOM(`<body>${html}</body>`).window.document.body.textContent
      ?.replace(/\s+/g, ' ')
      .trim() || ''
  )
}

function excerptFromHTML(html: string) {
  const text = plainTextFromHTML(html)
  return text.length <= 320 ? text : `${text.slice(0, 319).trimEnd()}…`
}

function plainTextLexicalState(text: string): NonNullable<Media['caption']> {
  return {
    root: {
      children: [
        {
          children: [
            {
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              text,
              type: 'text',
              version: 1,
            },
          ],
          direction: 'ltr',
          format: '',
          indent: 0,
          type: 'paragraph',
          version: 1,
        },
      ],
      direction: 'ltr',
      format: '',
      indent: 0,
      type: 'root',
      version: 1,
    },
  }
}

const developerAppendixMarkers = [
  'internal links',
  'json ld schema markup',
  'keyword coverage table',
]
// Headings whose text must match exactly (not merely start with) to avoid
// treating article prose that happens to open with these words as an appendix.
const developerAppendixHeadingMarkers = ['schema markup']
const openingMetaFieldLabels = new Set([
  'author',
  'canonical',
  'canonical url',
  'field',
  'focus keyword',
  'last updated',
  'meta description',
  'meta title',
  'primary keyword',
  'primary keyword msv',
  'reading time',
  'schema',
  'schema markup',
  'seo description',
  'seo title',
  'slug',
  'target word count',
  'url slug',
  'value',
])

function normalizedSectionTitle(value: string) {
  return value
    .toLowerCase()
    .replace(/[\u2010-\u2015—–_-]+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function isOpeningMetaBlockTitle(value: string) {
  const title = normalizedSectionTitle(value)
  return (
    title.startsWith('meta block') &&
    (title.includes('reference') || title.includes('not for page body'))
  )
}

function cleanMetaValue(value: string) {
  return value
    .replace(/\s*\(\s*\d+\s*chars?\s*\)\s*$/i, '')
    .replace(/\s*\[\s*\d+\s*chars?\s*\]\s*$/i, '')
    .trim()
}

export function extractGoogleDocumentReferences(html: string) {
  const dom = new JSDOM(html)
  const document = dom.window.document
  const meta = new Map<string, string>()
  const internalLinks: InternalLinkSuggestion[] = []

  for (const row of Array.from(document.querySelectorAll('tr'))) {
    const cells = Array.from(row.querySelectorAll('th,td'))
      .map((item) => cleanMetaValue(item.textContent || ''))
      .filter(Boolean)

    if (cells.length < 2) continue

    const label = normalizedSectionTitle(cells[0])
    if (
      [
        'meta title',
        'seo title',
        'meta description',
        'seo description',
        'url slug',
        'slug',
        'canonical',
        'canonical url',
        'primary keyword',
        'primary keyword msv',
        'focus keyword',
        'schema markup',
        'schema',
      ].includes(label)
    ) {
      meta.set(label, cells.slice(1).join(' ').trim())
    }
  }

  const appendixMarker = Array.from(document.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,td')).find(
    (element) => normalizedSectionTitle(element.textContent || '').startsWith('internal links'),
  )
  const appendixTable = appendixMarker
    ? Array.from(document.body.querySelectorAll('table')).find((table) =>
        Boolean(
          appendixMarker.compareDocumentPosition(table) &
          dom.window.Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      )
    : null

  if (appendixTable) {
    const rows = Array.from(appendixTable.querySelectorAll('tr'))
    const headers = Array.from(rows[0]?.querySelectorAll('th,td') || []).map((cell) =>
      normalizedSectionTitle(cell.textContent || ''),
    )
    const titleIndex = headers.findIndex((header) =>
      ['anchor text', 'title', 'page'].includes(header),
    )
    const urlIndex = headers.findIndex((header) => ['target url', 'url', 'link'].includes(header))
    const contextIndex = headers.findIndex((header) => header.includes('context'))

    for (const row of rows.slice(1)) {
      const cells = Array.from(row.querySelectorAll('th,td')).map((cell) =>
        cleanMetaValue(cell.textContent || ''),
      )
      const title = cells[titleIndex >= 0 ? titleIndex : 0] || ''
      const url = cells[urlIndex >= 0 ? urlIndex : 1] || ''
      const context = contextIndex >= 0 ? cells[contextIndex] || '' : ''

      if (title && /^(?:https?:\/\/|\/)/i.test(url)) {
        internalLinks.push({ context, title, url })
      }
    }
  }

  const metaValue = (...labels: string[]) =>
    labels.map((label) => meta.get(label)).find(Boolean) || ''
  const primaryKeyword = metaValue('primary keyword', 'primary keyword msv', 'focus keyword')
    .replace(/\s*\/\s*[\d,.]+\s*msv.*$/i, '')
    .replace(/\s*\([^)]*(?:msv|search volume)[^)]*\)\s*$/i, '')
    .trim()

  return {
    canonical: metaValue('canonical', 'canonical url'),
    internalLinks,
    metaDescription: metaValue('meta description', 'seo description'),
    metaTitle: metaValue('meta title', 'seo title'),
    primaryKeyword,
    schemaMarkupNotes: metaValue('schema markup', 'schema'),
    slug: metaValue('url slug', 'slug'),
  }
}

function parsePipeRowCells(text: string) {
  const trimmed = text.replace(/\s+/g, ' ').trim()
  if (!trimmed.includes('|')) return null

  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())

  return cells.length >= 2 ? cells : null
}

function isMarkdownSeparatorRow(cells: string[]) {
  return cells.every((cell) => !cell || /^:?-{2,}:?$/.test(cell))
}

// Earlier versions of this pipeline (and agency docs that contain markdown
// tables typed as plain text) leave tables behind as runs of paragraphs whose
// cells are joined with " | ". Rebuild those runs into real <table> elements
// so extractTablePlaceholders can turn them into styled Table blocks instead
// of publishing literal pipe characters.
function restoreFlattenedTables(document: Document) {
  const visited = new Set<Element>()

  for (const paragraph of Array.from(document.body.querySelectorAll('p'))) {
    if (visited.has(paragraph)) continue

    const run: { cells: string[]; element: Element }[] = []
    let current: Element | null = paragraph

    while (current && current.tagName === 'P') {
      const cells = parsePipeRowCells(current.textContent || '')
      if (!cells) break

      visited.add(current)
      run.push({ cells, element: current })
      current = current.nextElementSibling
    }

    const rows = run.filter((item) => !isMarkdownSeparatorRow(item.cells))
    if (rows.length < 2) continue

    const table = document.createElement('table')
    rows.forEach((row, rowIndex) => {
      const tr = document.createElement('tr')
      for (const cellText of row.cells) {
        const cell = document.createElement(rowIndex === 0 ? 'th' : 'td')
        cell.textContent = cellText
        tr.appendChild(cell)
      }
      table.appendChild(tr)
    })

    run[0].element.replaceWith(table)
    for (const item of run.slice(1)) {
      item.element.remove()
    }
  }
}

export function sanitizeGoogleDocumentHTML(html: string) {
  const dom = new JSDOM(html)
  const document = dom.window.document

  for (const element of Array.from(document.querySelectorAll('script,style,meta,link,title'))) {
    element.remove()
  }

  // Some agency docs carry the SEO meta table (Meta Title / Meta Description /
  // Slug / Canonical …) without any "META BLOCK — FOR DEV REFERENCE" heading,
  // so the title-based removal below never triggers and the table leaks into
  // the published article. Remove any table whose first-column labels are
  // predominantly meta field names, wherever it sits.
  for (const table of Array.from(document.body.querySelectorAll('table'))) {
    const firstCellLabels = Array.from(table.querySelectorAll('tr')).map((row) =>
      normalizedSectionTitle(row.querySelector('th,td')?.textContent || ''),
    )
    const matches = firstCellLabels.filter((label) => openingMetaFieldLabels.has(label)).length

    if (matches >= 2 && matches * 2 >= firstCellLabels.length) {
      table.remove()
    }
  }

  const openingMetaBlock = Array.from(document.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p')).find(
    (element) => isOpeningMetaBlockTitle(element.textContent || ''),
  )

  if (openingMetaBlock) {
    const firstFollowingH1 = Array.from(document.body.querySelectorAll('h1')).find((heading) =>
      Boolean(
        openingMetaBlock.compareDocumentPosition(heading) &
        dom.window.Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    )
    const followingMetaLabels = Array.from(
      document.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,td'),
    ).filter(
      (element) =>
        Boolean(
          openingMetaBlock.compareDocumentPosition(element) &
          dom.window.Node.DOCUMENT_POSITION_FOLLOWING,
        ) &&
        (!firstFollowingH1 ||
          Boolean(
            element.compareDocumentPosition(firstFollowingH1) &
            dom.window.Node.DOCUMENT_POSITION_FOLLOWING,
          )) &&
        openingMetaFieldLabels.has(normalizedSectionTitle(element.textContent || '')),
    )
    const boundary = followingMetaLabels.at(-1) || openingMetaBlock
    const followingHeadings = Array.from(
      document.body.querySelectorAll('h1,h2,h3,h4,h5,h6'),
    ).filter(
      (heading) =>
        Boolean(
          boundary.compareDocumentPosition(heading) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING,
        ) && !openingMetaFieldLabels.has(normalizedSectionTitle(heading.textContent || '')),
    )
    const nextArticleHeading = firstFollowingH1 || followingHeadings[0]

    if (nextArticleHeading) {
      const range = document.createRange()
      range.setStartBefore(openingMetaBlock)
      range.setEndBefore(nextArticleHeading)
      range.deleteContents()
    } else {
      const end = boundary.nextElementSibling || boundary
      const range = document.createRange()
      range.setStartBefore(openingMetaBlock)
      range.setEndAfter(end)
      range.deleteContents()
    }
  }

  const appendixStart = Array.from(document.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,td')).find(
    (element) => {
      const title = normalizedSectionTitle(element.textContent || '')
      const isHeading = /^h[1-6]$/i.test(element.tagName)

      return (
        developerAppendixMarkers.some((marker) => title.startsWith(marker)) ||
        (isHeading && developerAppendixHeadingMarkers.includes(title))
      )
    },
  )

  if (appendixStart) {
    const range = document.createRange()
    range.setStartBefore(appendixStart)
    range.setEndAfter(document.body.lastChild || appendixStart)
    range.deleteContents()
  }

  // Google Docs exports horizontal dividers as <hr>. Payload's headless
  // HTML-to-Lexical importer constructs horizontal-rule nodes through its own
  // bundled Lexical instance, which can be a different module instance than
  // the one the destination editor's node registry was built from — causing
  // a "does not subclass LexicalNode" / minified error #290 at publish time.
  // These dividers carry no meaningful content, so drop them entirely.
  for (const element of Array.from(document.body.querySelectorAll('hr'))) {
    element.remove()
  }

  restoreFlattenedTables(document)

  for (const element of Array.from(document.body.querySelectorAll('*'))) {
    element.removeAttribute('class')
    element.removeAttribute('id')
    element.removeAttribute('style')
    element.removeAttribute('data-sheets-value')
    element.removeAttribute('data-sheets-userformat')

    if (element.tagName === 'A') {
      const href = element.getAttribute('href') || ''
      if (!/^https?:\/\//i.test(href) && !href.startsWith('/')) {
        element.removeAttribute('href')
      }
    }
  }

  return document.body.innerHTML.trim()
}

const TABLE_PLACEHOLDER_TEXT = '⁣TABLE_PLACEHOLDER⁣'
const CTA_PLACEHOLDER_TEXT = '⁣CTA_PLACEHOLDER⁣'
const GOLD_RATE_PLACEHOLDER_TEXT = '⁣GOLD_RATE_PLACEHOLDER⁣'

type ExtractedTable = {
  blockType: 'table'
  hasHeaderRow: boolean
  rows: { cells: { text: string }[] }[]
}

type ExtractedCta = {
  blockType: 'blogCta'
  body: string
  heading: string
  phone: string
}

// The agency closes every article with the same call-to-action paragraph
// ("Ready to sell your gold? … Call: +91 …"). Published as prose it reads as
// a wall of text; the site renders it as a styled BlogCta block with a call
// button instead. Parse the paragraph into heading/body/phone parts.
function parseCtaParagraph(text: string): Omit<ExtractedCta, 'blockType'> | null {
  const normalized = text.replace(/\s+/g, ' ').trim()
  const mentionsBrand = /ready to sell your gold|attica gold/i.test(normalized)
  const phoneMatch = normalized.match(/call[\s:.-]*(\+?\d[\d\s-]{7,}\d)/i)

  if (!mentionsBrand || !phoneMatch) return null

  const phone = phoneMatch[1].replace(/\s+/g, ' ').trim()
  const withoutCall = normalized
    .replace(phoneMatch[0], '')
    .replace(/\s*[,;:–—-]\s*$/, '')
    .trim()
  const headingMatch = withoutCall.match(/^(.*?[?!])\s*(.*)$/)

  return {
    body: (headingMatch ? headingMatch[2] : withoutCall).trim(),
    heading: (headingMatch ? headingMatch[1] : '').trim(),
    phone,
  }
}

const CTA_CANDIDATE_SELECTOR = 'p, h1, h2, h3, h4, h5, h6, li, div'

function elementOwnText(element: Element) {
  // Skip container divs that wrap other block elements — only leaf-level
  // blocks can be the CTA text itself.
  if (element.querySelector('p, h1, h2, h3, h4, h5, h6, li, div, table')) return ''
  return (element.textContent || '').replace(/\s+/g, ' ').trim()
}

function topLevelAncestor(element: Element, body: HTMLElement) {
  let current = element
  while (current.parentElement && current.parentElement !== body) {
    current = current.parentElement
  }
  return current
}

// Mirrors extractTablePlaceholders: swap each closing CTA for a marker
// paragraph so it can be re-inserted as a BlogCta block after the
// HTML-to-Lexical conversion. The CTA may arrive as one paragraph or split
// across a short run of adjacent elements (Docs line breaks, headings, list
// items), so a lead element mentioning the pitch is merged with up to three
// following siblings until the phone number is found.
export function extractCtaPlaceholders(html: string) {
  const dom = new JSDOM(`<body>${html}</body>`)
  const document = dom.window.document
  const ctas: ExtractedCta[] = []
  const consumed = new Set<Element>()

  // Already-decorated CTA sections (inserted by decorateCtaSections when the
  // article was loaded into the editor) carry explicit markers — read their
  // fields directly instead of re-detecting text.
  for (const sectionEl of Array.from(document.body.querySelectorAll('[data-blog-cta]'))) {
    const heading = (sectionEl.querySelector('[data-cta-heading]')?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()
    const body = (sectionEl.querySelector('[data-cta-body]')?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim()
    const phone = (sectionEl.getAttribute('data-cta-phone') || '').trim()

    if (!heading && !body && !phone) {
      sectionEl.remove()
      continue
    }

    const placeholder = document.createElement('p')
    placeholder.textContent = CTA_PLACEHOLDER_TEXT
    const anchor = topLevelAncestor(sectionEl, document.body)
    anchor.before(placeholder)
    sectionEl.remove()
    if (anchor.isConnected && !(anchor.textContent || '').trim()) {
      anchor.remove()
    }

    ctas.push({ blockType: 'blogCta', body, heading, phone })
  }

  for (const element of Array.from(document.body.querySelectorAll(CTA_CANDIDATE_SELECTOR))) {
    if (consumed.has(element)) continue

    const ownText = elementOwnText(element)
    if (!ownText) continue

    let parsed = parseCtaParagraph(ownText)
    const run = [element]

    if (!parsed && /ready to sell your gold/i.test(ownText)) {
      let combined = ownText
      let current = element.nextElementSibling

      while (current && run.length < 4) {
        combined = `${combined} ${(current.textContent || '').replace(/\s+/g, ' ').trim()}`
        run.push(current)
        parsed = parseCtaParagraph(combined)
        if (parsed) break
        current = current.nextElementSibling
      }
    }

    if (!parsed) continue

    for (const item of run) consumed.add(item)

    const placeholder = document.createElement('p')
    placeholder.textContent = CTA_PLACEHOLDER_TEXT

    // insertBlockPlaceholders only walks top-level Lexical nodes, so the
    // marker must land directly under <body> even when the CTA text sat
    // inside a list or wrapper element.
    const anchor = topLevelAncestor(run[0], document.body)
    anchor.before(placeholder)
    for (const item of run) item.remove()
    if (anchor.isConnected && !(anchor.textContent || '').trim()) {
      anchor.remove()
    }

    ctas.push({ ...parsed, blockType: 'blogCta' })
  }

  return { ctas, html: document.body.innerHTML.trim() }
}

// Renders a CTA as a self-contained inline-styled section so it displays as
// the real button card inside the dashboard's contentEditable editor. The
// data-* markers survive sanitizeGoogleDocumentHTML (which strips style
// attributes but not data attributes), so extractCtaPlaceholders can convert
// the section into a BlogCta block losslessly at publish time.
// display:inline-block overrides Tailwind preflight's `svg { display:block }`,
// which would otherwise push each icon onto its own line above the label.
const CTA_ICON_STYLE = 'display:inline-block;width:16px;height:16px;margin-right:8px;flex-shrink:0;'
const CTA_PHONE_ICON_SVG =
  `<svg style="${CTA_ICON_STYLE}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
  '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
const CTA_MAP_PIN_ICON_SVG =
  `<svg style="${CTA_ICON_STYLE}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
  '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'

function renderCtaSectionHTML(cta: { body: string; heading: string; phone: string }) {
  const phoneDigits = cta.phone.replace(/[^+\d]/g, '')
  const buttonBase =
    'display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;padding:10px 22px;border-radius:999px;text-decoration:none;font-weight:700;font-size:14px;'

  return (
    `<section contenteditable="false" data-blog-cta="true" data-cta-phone="${escapeHTML(cta.phone)}" ` +
    'style="background:linear-gradient(135deg,#287f71,#1d5f55);border-radius:16px;padding:26px;margin:24px 0;color:#ffffff;">' +
    (cta.heading
      ? `<p data-cta-heading style="margin:0 0 10px;font-size:22px;font-weight:700;color:#ffffff;">${escapeHTML(cta.heading)}</p>`
      : '') +
    (cta.body
      ? `<p data-cta-body style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#e6f1ef;">${escapeHTML(cta.body)}</p>`
      : '') +
    '<div style="display:flex;flex-wrap:wrap;gap:10px;margin:0;">' +
    (phoneDigits
      ? `<a href="tel:${phoneDigits}" style="${buttonBase}background:#ffffff;color:#1d5f55;">${CTA_PHONE_ICON_SVG}Call ${escapeHTML(cta.phone)}</a>`
      : '') +
    `<a href="/branches" style="${buttonBase}border:2px solid rgba(255,255,255,0.75);color:#ffffff;">${CTA_MAP_PIN_ICON_SVG}Find your nearest branch</a>` +
    '</div></section>'
  )
}

// Replaces detected CTA text with the styled section markup when an article
// is loaded into the dashboard editor, so the reviewer sees the real button
// card there — and the same markup is what gets published.
export function decorateCtaSections(html: string) {
  const { ctas, html: withPlaceholders } = extractCtaPlaceholders(html)
  if (!ctas.length) return html

  const dom = new JSDOM(`<body>${withPlaceholders}</body>`)
  const document = dom.window.document
  let nextCtaIndex = 0

  for (const paragraph of Array.from(document.body.querySelectorAll('p'))) {
    if ((paragraph.textContent || '').trim() !== CTA_PLACEHOLDER_TEXT) continue

    const cta = ctas[nextCtaIndex]
    nextCtaIndex += 1
    if (!cta) break

    paragraph.insertAdjacentHTML('beforebegin', renderCtaSectionHTML(cta))
    paragraph.remove()
  }

  return document.body.innerHTML.trim()
}

// Finds the agency's "live gold rate widget" placeholder content — a marked
// section from a previous decoration, a one-cell table, or a run of
// paragraphs — and swaps each occurrence for a marker paragraph that
// insertBlockPlaceholders turns into a GoldRate block. Also drops the stale
// hardcoded "Today's IBJA rate: …" line the live widget replaces.
export function extractGoldRatePlaceholders(html: string) {
  const dom = new JSDOM(`<body>${html}</body>`)
  const document = dom.window.document
  let count = 0

  const placeMarker = (element: Element) => {
    const placeholder = document.createElement('p')
    placeholder.textContent = GOLD_RATE_PLACEHOLDER_TEXT
    const anchor = topLevelAncestor(element, document.body)
    anchor.before(placeholder)
    element.remove()
    if (anchor.isConnected && !(anchor.textContent || '').trim()) {
      anchor.remove()
    }
    count += 1
  }

  for (const section of Array.from(document.body.querySelectorAll('[data-gold-rate]'))) {
    placeMarker(section)
  }

  for (const table of Array.from(document.body.querySelectorAll('table'))) {
    if (isGoldRatePlaceholderText(table.textContent || '')) placeMarker(table)
  }

  for (const element of Array.from(
    document.body.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, div'),
  )) {
    if (!element.isConnected) continue

    const text = elementOwnText(element)
    if (!text) continue

    if (text === GOLD_RATE_PLACEHOLDER_TEXT) continue
    if (isGoldRatePlaceholderText(text)) {
      placeMarker(element)
      continue
    }
    if (STALE_IBJA_RATE_LINE.test(text) || /^display:$/i.test(text)) {
      element.remove()
    }
  }

  // The placeholder often spans several adjacent lines (label, embed note,
  // disclaimer) — collapse adjacent markers so only one widget is inserted.
  for (const paragraph of Array.from(document.body.querySelectorAll('p'))) {
    if ((paragraph.textContent || '').trim() !== GOLD_RATE_PLACEHOLDER_TEXT) continue

    const previous = paragraph.previousElementSibling
    if (previous && (previous.textContent || '').trim() === GOLD_RATE_PLACEHOLDER_TEXT) {
      paragraph.remove()
      count -= 1
    }
  }

  return { count, html: document.body.innerHTML.trim() }
}

const GOLD_TRENDING_ICON_SVG =
  `<svg style="${CTA_ICON_STYLE}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
  '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'

// Self-contained inline-styled gold rate card shown inside the dashboard
// editor and preview. The data-gold-rate marker survives sanitization, so
// publishing converts it into a real GoldRate block (which renders live
// rates on the site).
function renderGoldRateSectionHTML(rates: GoldRates | null) {
  const tiles = [
    { purity: '24K', value: rates ? formatRateForDisplay(rates.rate24k) : 'Live' },
    { purity: '22K', value: rates ? formatRateForDisplay(rates.rate22k) : 'Live' },
  ]
  const tileHTML = tiles
    .map(
      (tile, index) =>
        `<div style="padding:8px 14px;text-align:center;${index ? 'border-left:1px solid #ead3a2;' : ''}">` +
        `<span style="display:block;font-size:10px;font-weight:700;letter-spacing:.14em;color:#a80e15;">${tile.purity}</span>` +
        `<strong style="display:block;font-size:16px;color:#34291e;">${escapeHTML(tile.value)}</strong>` +
        '<span style="display:block;font-size:8px;font-weight:600;letter-spacing:.14em;color:#7a7a7a;">PER GRAM</span>' +
        '</div>',
    )
    .join('')

  return (
    '<section contenteditable="false" data-gold-rate="true" ' +
    'style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;background:linear-gradient(120deg,#8f080e,#b71920 55%,#8f080e);border-radius:12px;padding:16px 18px;margin:20px 0;color:#ffffff;">' +
    '<div style="min-width:220px;">' +
    `<p style="margin:0;display:flex;align-items:center;font-size:10px;font-weight:700;letter-spacing:.18em;color:#ffd579;">${GOLD_TRENDING_ICON_SVG}MARKET UPDATE</p>` +
    '<p style="margin:4px 0 0;font-size:17px;font-weight:700;color:#ffffff;">Today&rsquo;s Gold Rate</p>' +
    '<p style="margin:4px 0 0;font-size:11px;color:#fbd5d5;">Indicative rate — updates automatically on the published blog.</p>' +
    '</div>' +
    `<div style="display:flex;border:1px solid rgba(243,203,115,.7);border-radius:10px;background:#ffffff;overflow:hidden;">${tileHTML}</div>` +
    '</section>'
  )
}

// Replaces detected gold-rate placeholders with the styled card when an
// article is loaded into the dashboard editor.
export function decorateGoldRateSections(html: string, rates: GoldRates | null) {
  const { count, html: withMarkers } = extractGoldRatePlaceholders(html)
  if (!count) return html

  const dom = new JSDOM(`<body>${withMarkers}</body>`)
  const document = dom.window.document

  for (const paragraph of Array.from(document.body.querySelectorAll('p'))) {
    if ((paragraph.textContent || '').trim() !== GOLD_RATE_PLACEHOLDER_TEXT) continue

    paragraph.insertAdjacentHTML('beforebegin', renderGoldRateSectionHTML(rates))
    paragraph.remove()
  }

  return document.body.innerHTML.trim()
}

// Payload's headless HTML-to-Lexical converter has no concept of custom
// Blocks — it can only build nodes for registered Lexical *features* — so a
// <table> can't be converted directly into our Table block. It also can't be
// converted into a native Lexical TableNode: that hits a module-instance
// mismatch between the server-side converter's Lexical bundle and the
// browser-side admin editor's bundle, throwing minified Lexical error #290
// in the Live Preview panel (the same underlying issue as an earlier <hr>
// bug). Instead, replace each <table> with a marker paragraph here, convert
// the surrounding HTML normally, then swap each marker for a real Table
// block node in the resulting Lexical JSON (see insertTableBlocks).
function extractTablePlaceholders(html: string) {
  const dom = new JSDOM(`<body>${html}</body>`)
  const document = dom.window.document
  const tables: ExtractedTable[] = []

  for (const table of Array.from(document.body.querySelectorAll('table'))) {
    const rows = Array.from(table.querySelectorAll('tr')).map((row) => ({
      cells: Array.from(row.querySelectorAll('th,td')).map((cell) => ({
        text: (cell.textContent || '').replace(/\s+/g, ' ').trim(),
      })),
    }))

    if (!rows.some((row) => row.cells.some((cell) => cell.text))) {
      table.remove()
      continue
    }

    // Google Docs exports header cells as plain <td>, never <th>, so treat
    // the first row of any multi-row table as its header.
    const hasHeaderRow = table.querySelector('tr th') !== null || rows.length > 1
    const placeholder = document.createElement('p')
    placeholder.textContent = TABLE_PLACEHOLDER_TEXT
    table.replaceWith(placeholder)
    tables.push({ blockType: 'table', hasHeaderRow, rows })
  }

  return { html: document.body.innerHTML.trim(), tables }
}

// Walks the Lexical JSON produced from HTML containing the marker paragraphs
// extractTablePlaceholders left behind, replacing each with a real Table
// block node (the same shape Payload's BlocksFeature stores). Generic over
// the caller's editor-state type so it can be assigned straight into
// Payload's `content` field without a wider SerializedEditorState type
// breaking that field's contextual typing.
function insertBlockPlaceholders<T extends SerializedEditorState>(
  content: T,
  tables: ExtractedTable[],
  ctas: ExtractedCta[],
  faqSetIds: number[],
) {
  const root = content.root as unknown as { children: Record<string, unknown>[] }
  let nextTableIndex = 0
  let nextCtaIndex = 0

  root.children = root.children.flatMap((node) => {
    const marker = placeholderParagraphText(node)

    if (marker === TABLE_PLACEHOLDER_TEXT) {
      const table = tables[nextTableIndex]
      nextTableIndex += 1
      if (!table) return [node]

      return [
        {
          type: 'block',
          format: '',
          version: 2,
          fields: {
            blockType: table.blockType,
            hasHeaderRow: table.hasHeaderRow,
            rows: table.rows,
          },
        },
      ]
    }

    if (marker === GOLD_RATE_PLACEHOLDER_TEXT) {
      return [
        {
          type: 'block',
          format: '',
          version: 2,
          fields: { blockType: 'goldRate' },
        },
      ]
    }

    if (marker === CTA_PLACEHOLDER_TEXT) {
      const cta = ctas[nextCtaIndex]
      nextCtaIndex += 1
      if (!cta) return [node]

      return [
        {
          type: 'block',
          format: '',
          version: 2,
          fields: {
            blockType: cta.blockType,
            body: cta.body,
            heading: cta.heading,
            phone: cta.phone,
          },
        },
      ]
    }

    return [node]
  })

  if (faqSetIds.length) {
    let closingCtaIndex = root.children.length
    for (let index = root.children.length - 1; index >= 0; index -= 1) {
      const fields = root.children[index].fields as Record<string, unknown> | undefined
      if (root.children[index].type === 'block' && fields?.blockType === 'blogCta') {
        closingCtaIndex = index
        break
      }
    }
    root.children.splice(
      closingCtaIndex,
      0,
      ...faqSetIds.map((faqSet) => ({
        type: 'block',
        format: '',
        version: 2,
        fields: { blockType: 'faq', faqSet },
      })),
    )
  }

  return content
}

export function getFAQSetIdsFromContent(content: SerializedEditorState) {
  const root = content.root as unknown as { children?: Record<string, unknown>[] }
  return (root.children || []).flatMap((node) => {
    const fields = node.fields as Record<string, unknown> | undefined
    if (node.type !== 'block' || fields?.blockType !== 'faq') return []
    const value = fields.faqSet
    const id =
      typeof value === 'object' && value ? Number((value as { id?: unknown }).id) : Number(value)
    return Number.isInteger(id) && id > 0 ? [id] : []
  })
}

function placeholderParagraphText(node: Record<string, unknown>): string {
  if (node.type !== 'paragraph') return ''

  const children = node.children as Record<string, unknown>[] | undefined
  const text = children?.map((child) => child.text || '').join('') || ''
  return text.trim()
}

function escapeHTML(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Renders a stored Table block back into a real <table> when a published
// post's content is converted back to HTML for re-editing in the dashboard.
// Without this, convertLexicalToHTML has no built-in handling for our custom
// block and would silently drop it.
const tableBlockHTMLConverters: HTMLConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  blocks: {
    table: ({ node }: { node: { fields: unknown } }) => {
      const fields = node.fields as unknown as ExtractedTable
      const [headerRow, ...bodyRows] = fields.hasHeaderRow ? fields.rows : [null, ...fields.rows]
      const headerHTML = headerRow
        ? `<tr>${headerRow.cells.map((cell) => `<th>${escapeHTML(cell.text)}</th>`).join('')}</tr>`
        : ''
      const bodyHTML = bodyRows
        .filter((row): row is NonNullable<typeof row> => Boolean(row))
        .map(
          (row) =>
            `<tr>${row.cells.map((cell) => `<td>${escapeHTML(cell.text)}</td>`).join('')}</tr>`,
        )
        .join('')

      return `<table>${headerHTML}${bodyHTML}</table>`
    },
    // Round-trips a stored BlogCta block back into the plain closing
    // paragraph the agency doc format uses, so the dashboard editor shows
    // editable text and the next publish re-detects it as a CTA block.
    blogCta: ({ node }: { node: { fields: unknown } }) => {
      const fields = node.fields as unknown as ExtractedCta
      const text = [fields.heading, fields.body, fields.phone ? `Call: ${fields.phone}` : '']
        .map((part) => (part || '').trim())
        .filter(Boolean)
        .join(' ')

      return `<p>${escapeHTML(text)}</p>`
    },
    // Round-trips a stored GoldRate block into a marker section the editor
    // decoration re-renders as the styled card, and publishing converts back
    // into a GoldRate block.
    goldRate: () => '<section data-gold-rate="true"></section>',
    // FAQ sets are selected in the custom dashboard's Blocks panel and are
    // round-tripped separately so their shared content is never duplicated.
    faq: () => '',
  },
})

function googleDocumentExportURL(sourceURL: string) {
  const url = new URL(sourceURL)

  if (url.hostname !== 'docs.google.com') {
    throw new Error('The article source is not a Google Doc.')
  }

  const marker = '/document/d/'
  const start = url.pathname.indexOf(marker)
  const documentId =
    start >= 0
      ? url.pathname
          .slice(start + marker.length)
          .split('/')[0]
          ?.trim()
      : ''

  if (!documentId || !/^[a-zA-Z0-9_-]+$/.test(documentId)) {
    throw new Error('The linked Google Doc URL is not valid.')
  }

  return `https://docs.google.com/document/d/${documentId}/export?format=html`
}

async function fetchSourceArticleData(post: BlogSheetPost) {
  if (!post.contentLink) {
    throw new Error('This sheet row has no linked Google Doc.')
  }

  const response = await fetch(googleDocumentExportURL(post.contentLink), {
    cache: 'no-store',
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  })

  if (!response.ok) {
    throw new Error(
      `Could not read the linked Google Doc (HTTP ${response.status}). Ask the agency to enable link viewing.`,
    )
  }

  const rawHTML = await response.text()
  const references = extractGoogleDocumentReferences(rawHTML)
  const goldRates = await getCurrentBuyingGoldRates().catch(() => null)
  const html = decorateGoldRateSections(
    decorateCtaSections(sanitizeGoogleDocumentHTML(rawHTML)),
    goldRates,
  )

  if (plainTextFromHTML(html).length < 100) {
    throw new Error('The linked Google Doc did not contain a usable article.')
  }

  return { html, references }
}

async function getSourceArticleData(post: BlogSheetPost) {
  const cacheKey = `${post.contentLink}:${post.fingerprint}`
  const cached = articleCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) return cached.promise

  const promise = fetchSourceArticleData(post).catch((error) => {
    articleCache.delete(cacheKey)
    throw error
  })
  articleCache.set(cacheKey, {
    expiresAt: Date.now() + ARTICLE_CACHE_TTL_MS,
    promise,
  })

  return promise
}

export async function getSourceArticle(post: BlogSheetPost) {
  return (await getSourceArticleData(post)).html
}

// Short server-side cache for the full dashboard list: reopening the blogs
// page within the TTL skips the Google Sheets round-trips entirely.
// Invalidated after every publish so the list reflects the new post state.
const REVIEWABLE_DATA_TTL_MS = 60 * 1000
let reviewableDataCache: {
  expiresAt: number
  promise: ReturnType<typeof loadReviewableBlogData>
} | null = null

export async function getReviewableBlogData() {
  if (reviewableDataCache && reviewableDataCache.expiresAt > Date.now()) {
    return reviewableDataCache.promise
  }

  const promise = loadReviewableBlogData().catch((error) => {
    reviewableDataCache = null
    throw error
  })
  reviewableDataCache = {
    expiresAt: Date.now() + REVIEWABLE_DATA_TTL_MS,
    promise,
  }

  return promise
}

async function loadReviewableBlogData() {
  const data = await getBlogSheetData()
  const payload = await getPayload({ config: configPromise })
  const sourceSlugs = data.posts.map((post) => cleanSlug(post.slug)).filter(Boolean)
  const [existing, websiteStatuses] = await Promise.all([
    payload.find({
      collection: 'posts',
      depth: 0,
      limit: 1000,
      overrideAccess: true,
      pagination: false,
      where: {
        slug: { in: sourceSlugs },
      },
    }),
    getCachedWordPressStatuses(data),
  ])
  const bySlug = new Map(
    existing.docs.map((post) => [
      post.slug,
      {
        cmsPostId: post.id,
        cmsStatus: post._status === 'published' ? ('published' as const) : ('draft' as const),
        cmsTitle: post.title,
      },
    ]),
  )

  const posts = data.posts.map((post): ReviewableBlogPost => {
    const cms = bySlug.get(cleanSlug(post.slug))
    const website = websiteStatuses.get(post.blogNumber)

    return {
      ...post,
      cmsPostId: cms?.cmsPostId || null,
      cmsStatus: cms?.cmsStatus || null,
      cmsTitle: cms?.cmsTitle || '',
      published: website?.status === 'published',
      slug: cleanSlug(post.slug),
      websiteLastCheckedAt: website?.lastCheckedAt || null,
      websiteMatchConfidence: website?.confidence ?? null,
      websiteMatchMethod: website?.matchMethod || null,
      websiteStatus: website?.status || 'unchecked',
      wordpressLink: website?.wordpressLink || null,
      wordpressPostId: website?.wordpressPostId || null,
      wordpressSlug: website?.wordpressSlug || null,
    }
  })
  sourceCache = {
    expiresAt: Date.now() + SOURCE_CACHE_TTL_MS,
    posts: new Map(posts.map((post) => [post.id, post])),
  }

  return {
    ...data,
    posts,
    websiteStatusSummary: {
      ambiguous: [...websiteStatuses.values()].filter((item) => item.status === 'ambiguous').length,
      checked: websiteStatuses.size,
      lastCheckedAt:
        [...websiteStatuses.values()]
          .map((item) => item.lastCheckedAt)
          .filter((value): value is string => Boolean(value))
          .sort()
          .at(-1) || null,
      notFound: [...websiteStatuses.values()].filter((item) => item.status === 'not_found').length,
      published: [...websiteStatuses.values()].filter((item) => item.status === 'published').length,
    },
  }
}

export async function getReviewableBlogPost(sourceId: string) {
  if (sourceCache.expiresAt > Date.now()) {
    return sourceCache.posts.get(sourceId) || null
  }

  const data = await getReviewableBlogData()
  return data.posts.find((post) => post.id === sourceId) || null
}

export async function getReviewArticle(sourceId: string) {
  const source = await getReviewableBlogPost(sourceId)
  if (!source) {
    throw new Error('The source blog was not found.')
  }

  if (!source.cmsPostId) {
    const article = await getSourceArticleData(source)
    const focusKeywords = [
      article.references.primaryKeyword || source.keyword,
      ...source.secondaryKeywords,
    ]
      .filter(Boolean)
      .filter((value, index, values) => values.indexOf(value) === index)
      .join(', ')

    return {
      canonical: article.references.canonical || source.canonical,
      content: article.html,
      excerpt: excerptFromHTML(article.html),
      focusKeywords,
      faqSetIds: [],
      heroImage: null,
      internalLinks: article.references.internalLinks,
      metaDescription: article.references.metaDescription || source.metaDescription,
      metaTitle: article.references.metaTitle || source.metaTitle,
      origin: 'agency' as const,
      schemaMarkupNotes: article.references.schemaMarkupNotes || source.schemas,
      slug: cleanSlug(article.references.slug) || source.slug,
      title: source.title,
    }
  }

  const payload = await getPayload({ config: configPromise })
  const [post, sourceArticle] = await Promise.all([
    payload.findByID({
      collection: 'posts',
      depth: 1,
      id: source.cmsPostId,
      overrideAccess: true,
    }),
    getSourceArticleData(source).catch(() => null),
  ])
  const goldRates = await getCurrentBuyingGoldRates().catch(() => null)
  const content = decorateGoldRateSections(
    decorateCtaSections(
      sanitizeGoogleDocumentHTML(
        convertLexicalToHTML({
          converters: tableBlockHTMLConverters,
          data: post.content as SerializedEditorState,
          disableContainer: true,
        }),
      ),
    ),
    goldRates,
  )
  const heroImage = typeof post.heroImage === 'object' && post.heroImage ? post.heroImage : null
  const faqSetIds = getFAQSetIdsFromContent(post.content as SerializedEditorState)
  const heroCaption = heroImage?.caption
    ? plainTextFromHTML(
        convertLexicalToHTML({
          data: heroImage.caption as SerializedEditorState,
          disableContainer: true,
        }),
      )
    : ''

  return {
    canonical: post.meta?.canonicalUrl || source.canonical,
    content,
    excerpt: post.excerpt || excerptFromHTML(content),
    focusKeywords:
      post.meta?.focusKeywords ||
      [source.keyword, ...source.secondaryKeywords].filter(Boolean).join(', '),
    faqSetIds,
    heroImage: heroImage
      ? {
          alt: heroImage.alt || '',
          caption: heroCaption,
          description: heroImage.description || '',
          filename: heroImage.filename || '',
          id: heroImage.id,
          url: heroImage.url || '',
        }
      : null,
    internalLinks: sourceArticle?.references.internalLinks || [],
    metaDescription: post.meta?.description || source.metaDescription,
    metaTitle: post.meta?.title || source.metaTitle,
    origin: 'payload' as const,
    schemaMarkupNotes: post.meta?.schemaMarkupNotes || source.schemas,
    slug: post.slug,
    title: post.title,
  }
}

export async function publishReviewedBlog(input: PublishBlogInput) {
  const source = await getReviewableBlogPost(input.sourceId)

  if (!source) {
    throw new Error('The source blog is no longer present in the agency sheet.')
  }

  const title = input.title.trim()
  const slug = cleanSlug(input.slug)
  const contentHTML = sanitizeGoogleDocumentHTML(input.content.trim())

  if (!title || !slug || plainTextFromHTML(contentHTML).length < 100) {
    throw new Error('Title, URL slug, and reviewed article content are required.')
  }

  const payload = await getPayload({ config: configPromise })
  const duplicate = await payload.find({
    collection: 'posts',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    pagination: false,
    where: {
      and: [
        { slug: { equals: slug } },
        ...(source.cmsPostId ? [{ id: { not_equals: source.cmsPostId } }] : []),
      ],
    },
  })

  if (duplicate.docs[0] && source.cmsPostId) {
    // The sheet row is already linked to one post while a different post owns
    // this slug — updating either could clobber the wrong article, so stop.
    const existing = duplicate.docs[0]
    throw new DuplicateBlogSlugError({
      id: existing.id,
      slug: existing.slug || slug,
      status: existing._status === 'published' ? 'published' : 'draft',
      title: existing.title,
    })
  }

  // A post already using this slug is this article (published earlier via
  // WordPress import or a prior session) — adopt it and update in place
  // rather than refusing with a duplicate error.
  const adopted = !source.cmsPostId ? duplicate.docs[0] : null
  const targetId = source.cmsPostId || adopted?.id || null
  // Never demote an adopted live post to draft (e.g. via a Preview save made
  // before the dashboard knew the post existed).
  const status = adopted?._status === 'published' ? 'published' : input.status

  if (status === 'published' && !targetId && !input.heroImageId) {
    throw new Error('A featured image is required before publishing a new blog post.')
  }

  const { html: contentHTMLWithoutTables, tables } = extractTablePlaceholders(contentHTML)
  const { ctas, html: contentHTMLWithoutCtas } = extractCtaPlaceholders(contentHTMLWithoutTables)
  const { html: contentHTMLWithoutBlocks } = extractGoldRatePlaceholders(contentHTMLWithoutCtas)
  // Deliberately NOT editorConfigFactory.fromField: node classes taken from
  // the live Payload config live in the payload.config bundle graph, which
  // under Next dev/HMR can hold a different copy of `lexical` than the one
  // convertHTMLToLexical's headless editor is built with — registration then
  // throws "<X>Node does not subclass LexicalNode" (seen for
  // HorizontalRuleServerNode and ServerBlockNode). Building the features
  // right here means every node class and the headless editor share this
  // module's lexical instance. The conversion only needs the primitives the
  // sanitized Google Doc HTML can contain; tables and CTAs are injected
  // afterwards as raw block JSON, which involves no node classes at all.
  const editorConfig = await editorConfigFactory.fromFeatures({
    config: payload.config,
    features: [
      BoldFeature(),
      ItalicFeature(),
      UnderlineFeature(),
      StrikethroughFeature(),
      HeadingFeature({ enabledHeadingSizes: BLOG_CONTENT_HEADING_SIZES }),
      UnorderedListFeature(),
      OrderedListFeature(),
      BlockquoteFeature(),
      LinkFeature(),
    ],
  })
  const content = insertBlockPlaceholders(
    convertHTMLToLexical({
      editorConfig,
      html: contentHTMLWithoutBlocks,
      JSDOM,
    }),
    tables,
    ctas,
    input.faqSetIds,
  )
  const data = {
    _status: status,
    content,
    excerpt: input.excerpt.trim().slice(0, 320) || excerptFromHTML(contentHTML),
    // When updating an adopted post without a newly chosen image, leave its
    // existing featured image untouched instead of clearing it.
    ...(input.heroImageId || !targetId ? { heroImage: input.heroImageId } : {}),
    meta: {
      canonicalUrl: normalizeConfiguredPostCanonical(input.canonical.trim(), slug),
      description: input.metaDescription.trim().slice(0, 320),
      focusKeywords: input.focusKeywords.trim().slice(0, 1000),
      schemaMarkupNotes: input.schemaMarkupNotes.trim().slice(0, 2000),
      title: input.metaTitle.trim() || title,
    },
    publishedAt: status === 'published' ? new Date().toISOString() : undefined,
    slug,
    title,
  }
  await saveReviewedBlogImageAlt(payload, input)

  const created = targetId
    ? await payload.update({
        collection: 'posts',
        data,
        depth: 0,
        id: targetId,
        overrideAccess: true,
      })
    : await payload.create({
        collection: 'posts',
        data,
        depth: 0,
        overrideAccess: true,
      })

  const cachedSource = sourceCache.posts.get(source.id)
  if (cachedSource) {
    sourceCache.posts.set(source.id, {
      ...cachedSource,
      cmsPostId: created.id,
      cmsStatus: created._status === 'published' ? 'published' : 'draft',
      cmsTitle: created.title,
    })
  }
  reviewableDataCache = null

  return {
    heroImageId: created.heroImage,
    id: created.id,
    slug: created.slug,
    status: created._status,
    title: created.title,
  }
}

export async function saveReviewedBlogImageAlt(
  payload: Pick<Payload, 'update'>,
  input: Pick<PublishBlogInput, 'heroImageId' | 'imageAlt' | 'title'>,
) {
  // Older clients omit imageAlt. Preserve existing media metadata in that case,
  // and never modify an adopted post's image unless it was loaded in the editor.
  if (!input.heroImageId || input.imageAlt === undefined) return

  await payload.update({
    collection: 'media',
    data: { alt: (input.imageAlt.trim() || input.title.trim()).slice(0, 255) },
    id: input.heroImageId,
    overrideAccess: true,
  })
}

function slugifyFilenameBase(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
}

function fileExtension(file: File) {
  const dotIndex = file.name.lastIndexOf('.')
  if (dotIndex > 0) return file.name.slice(dotIndex + 1).toLowerCase()

  return { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[file.type] || 'jpg'
}

export async function createBlogMedia(input: BlogMediaUploadInput) {
  const payload = await getPayload({ config: configPromise })

  const captionText = input.caption.trim().slice(0, 1000)
  const caption = captionText ? plainTextLexicalState(captionText) : undefined
  const buffer = Buffer.from(await input.file.arrayBuffer())
  const filenameBase = slugifyFilenameBase(input.title || '')
  const filename = filenameBase ? `${filenameBase}.${fileExtension(input.file)}` : input.file.name
  const created = await payload.create({
    collection: 'media',
    data: {
      alt: input.alt.trim().slice(0, 255),
      ...(caption ? { caption } : {}),
      description: input.description.trim().slice(0, 5000),
    },
    depth: 0,
    file: {
      data: buffer,
      mimetype: input.file.type,
      name: filename,
      size: buffer.length,
    },
    overrideAccess: true,
  })

  return {
    alt: created.alt || '',
    caption: captionText,
    description: created.description || '',
    filename: created.filename || input.file.name,
    id: created.id,
    mimeType: created.mimeType || input.file.type,
    ogHeight: created.sizes?.og?.height || 630,
    ogMimeType: created.sizes?.og?.mimeType || created.mimeType || input.file.type,
    ogUrl: created.sizes?.og?.url || created.url || '',
    ogWidth: created.sizes?.og?.width || 1200,
    url: created.url || '',
  }
}
