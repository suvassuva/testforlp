import { JSDOM } from 'jsdom'

import { titleTokens } from './blogAutoPublishSelection'
import { isGoldRatePlaceholderText } from './goldRatePlaceholders'

// SEO tidy-up applied to an agency article before it is auto-published:
//  - drops empty paragraphs (they render as blank gaps at the top),
//  - drops the Doc's own title heading, which the page already shows as H1,
//  - turns the Doc's "Internal links" suggestions into real links inside the
//    text, only for pages that exist on the site,
//  - links the first mention of a main service ("sell gold", "pledged gold",
//    "gold rate today") to its page, and
//  - adds a short "Related guides" list of the closest existing posts.
// Facts, numbers, tables and the closing call-to-action are not touched.

export type InternalLinkSuggestion = { context?: string; title: string; url: string }

export type SitePostRef = { slug: string; title: string }

export type SeoPolishReport = {
  html: string
  relatedAdded: Array<{ path: string; title: string }>
  linksAdded: Array<{ anchor: string; path: string }>
  linksSkipped: Array<{ anchor: string; reason: string; url: string }>
  removedEmpty: number
  removedTitleHeading: boolean
}

const MAX_LINKS = 5
const MAX_RELATED = 3

// Main service pages and the wording that should point to them, most
// specific first. Only the first mention in the article is linked.
const SERVICE_LINKS: Array<{ path: string; phrases: string[] }> = [
  { path: '/release-pledged-gold/', phrases: ['release pledged gold', 'release your pledged gold', 'pledged gold'] },
  { path: '/sell-gold/', phrases: ['sell your gold', 'sell gold', 'selling gold'] },
  { path: '/online-gold-rate/', phrases: ["today's gold rate", 'live gold rate', 'gold rate today'] },
]

// Words too common in this site's titles to say two posts are related.
const GENERIC_WORDS = new Set([
  '18k',
  '22k',
  '24k',
  'attica',
  'best',
  'buy',
  'company',
  'gold',
  'guide',
  'live',
  'near',
  'price',
  'rate',
  'sell',
  'selling',
  'today',
  'tips',
  // Everyday filler that says nothing about the topic.
  'about',
  'actually',
  'after',
  'all',
  'also',
  'any',
  'be',
  'before',
  'did',
  'does',
  'explained',
  'get',
  'has',
  'have',
  'like',
  'make',
  'many',
  'more',
  'most',
  'much',
  'need',
  'new',
  'not',
  'should',
  'than',
  'that',
  'this',
  'use',
  'used',
  'uses',
  'using',
  'very',
  'will',
  'without',
])

/**
 * Up to `limit` existing posts whose titles share the most distinctive words
 * with this title (rare words such as a city, "bhori" or "hallmark" weigh
 * more than common ones).
 */
export function pickRelatedPosts(input: {
  limit?: number
  ownSlug: string
  posts: SitePostRef[]
  title: string
}) {
  const limit = input.limit ?? MAX_RELATED
  const own = new Set([...titleTokens(input.title)].filter((word) => !GENERIC_WORDS.has(word)))
  if (!own.size) return []

  const frequency = new Map<string, number>()
  for (const post of input.posts) {
    for (const word of titleTokens(post.title)) frequency.set(word, (frequency.get(word) || 0) + 1)
  }
  const total = Math.max(input.posts.length, 1)
  const weight = (word: string) => Math.log((total + 1) / ((frequency.get(word) || 0) + 1))

  const seenTitles = new Set<string>()
  return input.posts
    .filter((post) => post.slug && post.slug !== input.ownSlug)
    .map((post) => {
      const shared = [...titleTokens(post.title)].filter((word) => own.has(word))
      return { post, score: shared.reduce((sum, word) => sum + weight(word), 0), shared }
    })
    // A single very common shared word ("hallmark" on 40 posts) is too weak.
    .filter((item) => item.shared.length >= 2 || item.score >= Math.log((total + 1) / 21))
    .sort((left, right) => right.score - left.score || left.post.title.localeCompare(right.post.title))
    .filter((item) => {
      const key = item.post.title.trim().toLowerCase()
      if (seenTitles.has(key)) return false
      seenTitles.add(key)
      return true
    })
    .slice(0, limit)
    .map((item) => item.post)
}
const SITE_HOSTS = /^(?:www\.)?atticagoldcompany\.com$/i

function plain(text: string) {
  return text.replace(/[​-‍⁠﻿]/g, '').replace(/\s+/g, ' ').trim()
}

function comparable(text: string) {
  return plain(text)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** Site path for an internal link, or '' if it points somewhere else. */
export function internalPath(url: string) {
  const value = String(url || '').trim()
  if (!value) return ''
  if (value.startsWith('/') && !value.startsWith('//')) {
    const pathOnly = value.split(/[?#]/)[0]
    return pathOnly.endsWith('/') ? pathOnly : `${pathOnly}/`
  }
  try {
    const parsed = new URL(value)
    if (!SITE_HOSTS.test(parsed.hostname)) return ''
    const pathOnly = parsed.pathname || '/'
    return pathOnly.endsWith('/') ? pathOnly : `${pathOnly}/`
  } catch {
    return ''
  }
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isInsideCta(element: Element) {
  // The closing "Ready to sell your gold?" run is left exactly as written.
  let current: Element | null = element
  for (let step = 0; current && step < 4; step++) {
    if (/ready to sell your gold/i.test(current.textContent || '')) return true
    current = current.previousElementSibling
  }
  return false
}

function linkableBlocks(document: Document) {
  return Array.from(document.body.querySelectorAll('p, li')).filter((element) => {
    if (element.closest('table, a, h1, h2, h3, h4, h5, h6, [data-blog-cta], [data-gold-rate]')) return false
    if (element.querySelector('a, p, li, ul, ol, table, img')) return false
    const text = plain(element.textContent || '')
    if (!text) return false
    if (isGoldRatePlaceholderText(text)) return false
    if (/CTA_PLACEHOLDER|TABLE_PLACEHOLDER/.test(text)) return false
    if (isInsideCta(element)) return false
    return true
  })
}

/** Wraps the first whole-word match of `anchor` in `block` with a link. */
function linkFirstMatch(block: Element, anchor: string, path: string) {
  const document = block.ownerDocument
  const pattern = new RegExp(`(^|[^A-Za-z0-9])(${escapeRegExp(anchor)})(?=$|[^A-Za-z0-9])`, 'i')
  const walker = document.createTreeWalker(block, 4 /* NodeFilter.SHOW_TEXT */)

  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const match = pattern.exec(node.data)
    if (!match) continue
    const start = match.index + match[1].length
    const matched = node.splitText(start)
    matched.splitText(match[2].length)
    const link = document.createElement('a')
    link.setAttribute('href', path)
    link.textContent = matched.data
    matched.replaceWith(link)
    return true
  }
  return false
}

export async function polishBlogForSeo(input: {
  html: string
  internalLinks: InternalLinkSuggestion[]
  /** Resolves true only when the site path returns a live page. */
  pageExists: (path: string) => Promise<boolean>
  ownSlug: string
  /** Published posts on the site, used for the "Related guides" list. */
  relatedPosts?: SitePostRef[]
  title: string
}): Promise<SeoPolishReport> {
  const dom = new JSDOM(`<body>${input.html}</body>`)
  const document = dom.window.document
  const report: SeoPolishReport = {
    html: input.html,
    linksAdded: [],
    linksSkipped: [],
    relatedAdded: [],
    removedEmpty: 0,
    removedTitleHeading: false,
  }

  // 1. Empty paragraphs and headings.
  for (const element of Array.from(document.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6'))) {
    if (element.closest('table')) continue
    if (element.querySelector('img, a, br + br')) continue
    if (!plain(element.textContent || '')) {
      element.remove()
      report.removedEmpty++
    }
  }

  // 2. The Doc's own title heading (the page template already renders the H1).
  const firstHeading = document.body.querySelector('h1, h2')
  if (firstHeading) {
    const before = Array.from(document.body.querySelectorAll('p, li, table')).some(
      (element) =>
        Boolean(element.compareDocumentPosition(firstHeading) & dom.window.Node.DOCUMENT_POSITION_FOLLOWING) &&
        plain(element.textContent || ''),
    )
    if (!before && comparable(firstHeading.textContent || '') === comparable(input.title)) {
      firstHeading.remove()
      report.removedTitleHeading = true
    }
  }

  // 3. Internal links from the Doc's suggestions.
  const ownPath = `/blogs/${input.ownSlug}/`
  const usedPaths = new Set<string>()
  const usedBlocks = new Set<Element>()
  const blocks = linkableBlocks(document)

  for (const suggestion of input.internalLinks) {
    if (report.linksAdded.length >= MAX_LINKS) break
    const anchor = plain(suggestion.title).replace(/^["'“‘]+|["'”’]+$/g, '')
    const path = internalPath(suggestion.url)
    const skip = (reason: string) =>
      report.linksSkipped.push({ anchor, reason, url: suggestion.url })

    if (!path) {
      skip('not a link to this site')
      continue
    }
    if (path === ownPath) {
      skip('links to the article itself')
      continue
    }
    if (usedPaths.has(path)) {
      skip('page already linked')
      continue
    }
    if (anchor.length < 3 || anchor.split(' ').length > 10) {
      skip('anchor text is not usable')
      continue
    }

    const block = blocks.find(
      (element) =>
        !usedBlocks.has(element) &&
        new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(anchor)}($|[^A-Za-z0-9])`, 'i').test(
          element.textContent || '',
        ),
    )
    if (!block) {
      skip('anchor text not found in the article')
      continue
    }

    let exists = false
    try {
      exists = await input.pageExists(path)
    } catch {
      exists = false
    }
    if (!exists) {
      skip('page does not exist on the site')
      continue
    }

    if (linkFirstMatch(block, anchor, path)) {
      usedPaths.add(path)
      usedBlocks.add(block)
      report.linksAdded.push({ anchor, path })
    } else {
      skip('anchor text not found in the article')
    }
  }

  const exists = async (path: string) => {
    try {
      return await input.pageExists(path)
    } catch {
      return false
    }
  }

  // 4. First mention of a main service links to its page.
  for (const service of SERVICE_LINKS) {
    if (usedPaths.has(service.path)) continue
    for (const phrase of service.phrases) {
      const block = blocks.find(
        (element) =>
          !usedBlocks.has(element) &&
          !element.querySelector('a') &&
          new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(phrase)}($|[^A-Za-z0-9])`, 'i').test(
            element.textContent || '',
          ),
      )
      if (!block) continue
      if (!(await exists(service.path))) break
      if (linkFirstMatch(block, phrase, service.path)) {
        usedPaths.add(service.path)
        usedBlocks.add(block)
        report.linksAdded.push({ anchor: phrase, path: service.path })
      }
      break
    }
  }

  // 5. "Related guides": closest existing posts, placed before the FAQ
  // section (or the closing call-to-action), otherwise at the end.
  const related: Array<{ path: string; title: string }> = []
  for (const post of pickRelatedPosts({
    limit: MAX_RELATED + 3,
    ownSlug: input.ownSlug,
    posts: input.relatedPosts || [],
    title: input.title,
  })) {
    if (related.length >= MAX_RELATED) break
    const path = `/blogs/${post.slug}/`
    if (usedPaths.has(path) || path === ownPath) continue
    if (!(await exists(path))) continue
    related.push({ path, title: plain(post.title) })
    usedPaths.add(path)
  }

  if (related.length) {
    const heading = Array.from(document.body.querySelectorAll('h2, h3')).find((element) =>
      /^(frequently asked questions|faqs?)\b|ready to sell your gold/i.test(plain(element.textContent || '')),
    )
    const intro = document.createElement('p')
    const label = document.createElement('strong')
    label.textContent = 'Related guides'
    intro.appendChild(label)
    const list = document.createElement('ul')
    for (const item of related) {
      const entry = document.createElement('li')
      const link = document.createElement('a')
      link.setAttribute('href', item.path)
      link.textContent = item.title
      entry.appendChild(link)
      list.appendChild(entry)
    }
    if (heading) {
      heading.before(intro, list)
    } else {
      document.body.append(intro, list)
    }
    report.relatedAdded = related
  }

  report.html = document.body.innerHTML
  return report
}

/**
 * Short summary shown under the post title and in blog cards. Uses the
 * agency's meta description (written for search results); falls back to the
 * opening paragraph, cut at a sentence end.
 */
export function buildExcerpt(input: { html: string; metaDescription: string; title: string }) {
  const meta = plain(input.metaDescription)
  if (meta.length >= 60) return meta.slice(0, 320)

  const document = new JSDOM(`<body>${input.html}</body>`).window.document
  const title = comparable(input.title)
  const paragraph = Array.from(document.body.querySelectorAll('p'))
    .filter((element) => !element.closest('table'))
    .map((element) => plain(element.textContent || ''))
    .find((text) => text.length >= 60 && comparable(text) !== title)
  if (!paragraph) return meta

  if (paragraph.length <= 300) return paragraph
  const cut = paragraph.slice(0, 300)
  const stop = cut.lastIndexOf('. ')
  return stop > 80 ? cut.slice(0, stop + 1) : `${cut.trimEnd()}…`
}
