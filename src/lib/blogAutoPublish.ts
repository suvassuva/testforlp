import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

import configPromise from '@payload-config'
import { getPayload } from 'payload'

import {
  findExistingMatch,
  indiaDate,
  normalizeSlug,
  selectAutoPublishCandidates,
  type AutoPublishSkip,
  type ExistingSitePost,
} from './blogAutoPublishSelection'
import {
  cleanSlug,
  getReviewArticle,
  getReviewableBlogData,
  plainTextFromHTML,
  publishReviewedBlog,
} from './blogReview'
import { aiTellCount, humanizeBlogHTML } from './blogHumanize'
import { buildExcerpt, polishBlogForSeo, type SeoPolishReport } from './blogSeoPolish'
import { markBlogRowUploaded } from './blogSheet'

// Guard rails: a run never publishes more than this, whatever is asked.
const HARD_MAX_PER_DAY = 10
const MIN_ARTICLE_WORDS = 300
const MAX_AI_PHRASES_AFTER_CLEANUP = 6
const LOCK_STALE_MS = 30 * 60 * 1000

export type AutoPublishedBlog = {
  aiTellsAfter: { dashes: number; phrases: number }
  aiTellsBefore: { dashes: number; phrases: number }
  blocksEdited: number
  blogNumber: number
  internalLinksAdded: SeoPolishReport['linksAdded']
  relatedAdded: SeoPolishReport['relatedAdded']
  markedGreen: boolean
  markError?: string
  postId: number | string
  slug: string
  title: string
  url: string
}

export type AutoPublishPlanned = {
  blogNumber: number
  editPreview?: {
    aiTellsAfter: { dashes: number; phrases: number }
    aiTellsBefore: { dashes: number; phrases: number }
    deleted: number
    edited: number
    html: string
    originalHTML: string
    rejected: Array<{ id: number; reason: string }>
  }
  excerpt: string
  internalLinks?: Pick<
    SeoPolishReport,
    'linksAdded' | 'linksSkipped' | 'relatedAdded' | 'removedEmpty' | 'removedTitleHeading'
  >
  metaDescription: string
  metaTitle: string
  slug: string
  title: string
  url: string
  words: number
}

export type AutoPublishReport = {
  date: string
  dryRun: boolean
  errors: AutoPublishSkip[]
  limit: number
  message: string
  planned: AutoPublishPlanned[]
  published: AutoPublishedBlog[]
  publishedEarlierToday: number
  /** Dry run only: every blog still waiting in the queue, in order. */
  queue?: Array<{ blogNumber: number; title: string }>
  skipped: AutoPublishSkip[]
  startAt: number
}

type DailyState = {
  date: string
  published: Array<{ at: string; blogNumber: number; postId: number | string; slug: string }>
}

type StateFile = {
  days: Record<string, DailyState>
  lock?: { at: string }
}

export type HeroImageResolver = (article: {
  blogNumber: number
  excerpt: string
  title: string
}) => Promise<number>

function siteURL(slug: string) {
  const base = (process.env.NEXT_PUBLIC_SERVER_URL || 'https://www.atticagoldcompany.com').replace(
    /\/$/,
    '',
  )
  return `${base}/blogs/${slug}/`
}

// A suggested internal link is only used when the page answers 200 on this
// server (drafts, removed pages and redirects are left unlinked).
function localPageExists() {
  const port = process.env.PORT?.trim() || '3000'
  const checked = new Map<string, boolean>()
  return async (sitePath: string) => {
    if (checked.has(sitePath)) return checked.get(sitePath)!
    const response = await fetch(`http://127.0.0.1:${port}${sitePath}`, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(15_000),
    })
    const ok = response.status === 200
    checked.set(sitePath, ok)
    return ok
  }
}

function stateFilePath() {
  return (
    process.env.BLOG_AUTO_PUBLISH_STATE_FILE?.trim() ||
    path.join(process.cwd(), '.blog-auto-publish', 'state.json')
  )
}

async function readState(): Promise<StateFile> {
  try {
    const parsed = JSON.parse(await readFile(stateFilePath(), 'utf8')) as StateFile
    return { days: parsed.days || {}, lock: parsed.lock }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { days: {} }
    // A corrupt state file must stop publishing rather than reset the daily cap.
    throw new Error(`Could not read the auto-publish state file: ${String(error)}`)
  }
}

async function writeState(state: StateFile) {
  const file = stateFilePath()
  await mkdir(path.dirname(file), { recursive: true })
  const temporary = `${file}.${process.pid}.tmp`
  await writeFile(temporary, JSON.stringify(state, null, 2))
  await rename(temporary, file)
}

declare global {
  var atticaBlogAutoPublishRunning: boolean | undefined
}

export function autoPublishSettings() {
  const limit = Number(process.env.BLOG_AUTO_PUBLISH_PER_DAY || 5)
  const startAt = Number(process.env.BLOG_AUTO_PUBLISH_START_AT || 0)

  return {
    enabled: process.env.BLOG_AUTO_PUBLISH_ENABLED === 'true',
    limit: Number.isInteger(limit) && limit > 0 ? Math.min(limit, HARD_MAX_PER_DAY) : 5,
    startAt: Number.isInteger(startAt) && startAt > 0 ? startAt : 0,
  }
}

async function loadExistingPosts(): Promise<Array<ExistingSitePost & { published: boolean }>> {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'posts',
    depth: 0,
    draft: true,
    limit: 0,
    overrideAccess: true,
    pagination: false,
    select: { _status: true, slug: true, title: true },
  })

  return result.docs.map((post) => ({
    published: post._status === 'published',
    slug: post.slug || '',
    title: post.title || '',
  }))
}

/**
 * Publishes the next blogs from the agency sheet, oldest blog number first.
 * With dryRun it only reports what it would publish and changes nothing.
 */
export async function runBlogAutoPublish(options: {
  dryRun: boolean
  /** Dry run only: also run the style edit and return before/after HTML. */
  previewEdits?: boolean
  heroImage?: HeroImageResolver
  now?: Date
}): Promise<AutoPublishReport> {
  const settings = autoPublishSettings()
  const now = options.now || new Date()
  const date = indiaDate(now)
  const report: AutoPublishReport = {
    date,
    dryRun: options.dryRun,
    errors: [],
    limit: settings.limit,
    message: '',
    planned: [],
    published: [],
    publishedEarlierToday: 0,
    skipped: [],
    startAt: settings.startAt,
  }

  if (!settings.startAt) {
    report.message = 'BLOG_AUTO_PUBLISH_START_AT is not set; nothing was done.'
    return report
  }

  if (!options.dryRun) {
    if (!settings.enabled) {
      report.message = 'Auto-publishing is switched off (BLOG_AUTO_PUBLISH_ENABLED is not true).'
      return report
    }
    if (!options.heroImage) {
      report.message = 'No featured image is configured; nothing was published.'
      return report
    }
    if (globalThis.atticaBlogAutoPublishRunning) {
      report.message = 'Another auto-publish run is already in progress.'
      return report
    }
  }

  const state = await readState()
  const today = state.days[date] || { date, published: [] }
  report.publishedEarlierToday = today.published.length
  const remaining = Math.max(0, settings.limit - today.published.length)

  if (!options.dryRun) {
    if (state.lock && now.getTime() - Date.parse(state.lock.at) < LOCK_STALE_MS) {
      report.message = 'Another auto-publish run holds the lock; nothing was done.'
      return report
    }
    if (remaining === 0) {
      report.message = `Already published ${today.published.length} blogs today (${date}); limit is ${settings.limit}.`
      return report
    }
    globalThis.atticaBlogAutoPublishRunning = true
    await writeState({ ...state, lock: { at: now.toISOString() } })
  }

  try {
    const data = await getReviewableBlogData()
    const existing = await loadExistingPosts()
    const { eligible, isRare, skipped } = selectAutoPublishCandidates({
      existing,
      limit: settings.limit,
      posts: data.posts,
      startAt: settings.startAt,
    })
    report.skipped.push(...skipped)
    if (options.dryRun) {
      report.queue = eligible.map((post) => ({ blogNumber: post.blogNumber, title: post.title }))
    }
    const pageExists = localPageExists()

    const wanted = options.dryRun ? settings.limit : remaining

    for (const post of eligible) {
      if (report.planned.length + report.published.length >= wanted) break

      const skip = (reason: string) =>
        report.skipped.push({ blogNumber: post.blogNumber, reason, title: post.title })

      let article: Awaited<ReturnType<typeof getReviewArticle>>
      try {
        article = await getReviewArticle(post.id)
      } catch (error) {
        skip(`could not read the Google Doc: ${error instanceof Error ? error.message : String(error)}`)
        continue
      }

      if (article.origin !== 'agency') {
        skip('the site already has a post for this sheet row')
        continue
      }

      const slug = cleanSlug(article.slug)
      const title = article.title.trim()
      const words = plainTextFromHTML(article.content).split(' ').filter(Boolean).length

      // The Google Doc can carry its own slug; check it against the site too.
      const docMatch = findExistingMatch({ slug, title }, existing, isRare)
      if (docMatch) {
        skip(`already on the site: ${docMatch.reason}`)
        continue
      }
      if (!slug || slug !== normalizeSlug(slug)) {
        skip('the URL slug is not usable')
        continue
      }
      if (words < MIN_ARTICLE_WORDS) {
        skip(`the Google Doc has only ${words} words (minimum ${MIN_ARTICLE_WORDS})`)
        continue
      }
      if (!article.metaTitle.trim() || !article.metaDescription.trim()) {
        skip('meta title or meta description is missing')
        continue
      }

      const excerpt = buildExcerpt({
        html: article.content,
        metaDescription: article.metaDescription,
        title,
      })

      if (options.dryRun) {
        let editPreview: AutoPublishPlanned['editPreview']
        let internalLinks: AutoPublishPlanned['internalLinks']
        if (options.previewEdits) {
          try {
            const edit = await humanizeBlogHTML({ html: article.content, title })
            const seo = await polishBlogForSeo({
              html: edit.html,
              internalLinks: article.internalLinks,
              ownSlug: slug,
              pageExists,
              relatedPosts: existing.filter((item) => item.published),
              title,
            })
            internalLinks = {
              linksAdded: seo.linksAdded,
              linksSkipped: seo.linksSkipped,
              relatedAdded: seo.relatedAdded,
              removedEmpty: seo.removedEmpty,
              removedTitleHeading: seo.removedTitleHeading,
            }
            editPreview = {
              aiTellsAfter: aiTellCount(edit.html),
              aiTellsBefore: aiTellCount(article.content),
              deleted: edit.deleted,
              edited: edit.edited,
              html: seo.html,
              originalHTML: article.content,
              rejected: edit.rejected,
            }
          } catch (error) {
            skip(`style edit failed: ${error instanceof Error ? error.message : String(error)}`)
            continue
          }
        }
        report.planned.push({
          editPreview,
          blogNumber: post.blogNumber,
          excerpt,
          internalLinks,
          metaDescription: article.metaDescription,
          metaTitle: article.metaTitle,
          slug,
          title,
          url: siteURL(slug),
          words,
        })
        continue
      }

      try {
        // Edit out AI-sounding writing first. If this fails the blog is not
        // published today (it stays in the queue for the next run).
        const aiTellsBefore = aiTellCount(article.content)
        const edit = await humanizeBlogHTML({ html: article.content, title })
        const aiTellsAfter = aiTellCount(edit.html)
        if (aiTellsAfter.phrases > MAX_AI_PHRASES_AFTER_CLEANUP) {
          skip(`still reads as AI-written after clean-up (${aiTellsAfter.phrases} stock phrases); left for a person to edit`)
          continue
        }
        const seo = await polishBlogForSeo({
          html: edit.html,
          internalLinks: article.internalLinks,
          ownSlug: slug,
          pageExists,
          relatedPosts: existing.filter((item) => item.published),
          title,
        })
        const editedWords = plainTextFromHTML(seo.html).split(' ').filter(Boolean).length
        if (editedWords < MIN_ARTICLE_WORDS) {
          throw new Error(`the edited article has only ${editedWords} words`)
        }

        const heroImageId = await options.heroImage!({
          blogNumber: post.blogNumber,
          excerpt,
          title,
        })
        const created = await publishReviewedBlog({
          canonical: article.canonical,
          content: seo.html,
          excerpt,
          faqSetIds: [],
          focusKeywords: article.focusKeywords,
          heroImageId,
          metaDescription: article.metaDescription,
          metaTitle: article.metaTitle,
          schemaMarkupNotes: article.schemaMarkupNotes,
          slug,
          sourceId: post.id,
          status: 'published',
          title,
        })

        if (created.status !== 'published') {
          throw new Error(`the post was saved as ${created.status}, not published`)
        }

        existing.push({ published: true, slug: created.slug || slug, title })
        today.published.push({
          at: new Date().toISOString(),
          blogNumber: post.blogNumber,
          postId: created.id,
          slug: created.slug || slug,
        })
        const latest = await readState()
        await writeState({ ...latest, days: { ...latest.days, [date]: today }, lock: { at: now.toISOString() } })

        const entry: AutoPublishedBlog = {
          aiTellsAfter,
          aiTellsBefore,
          blocksEdited: edit.edited,
          blogNumber: post.blogNumber,
          internalLinksAdded: seo.linksAdded,
          relatedAdded: seo.relatedAdded,
          markedGreen: false,
          postId: created.id,
          slug: created.slug || slug,
          title,
          url: siteURL(created.slug || slug),
        }
        try {
          await markBlogRowUploaded({
            contentRow: post.contentRow,
            sheetGid: data.sheetGid,
            spreadsheetId: data.spreadsheetId,
          })
          entry.markedGreen = true
        } catch (error) {
          entry.markError = error instanceof Error ? error.message : String(error)
        }
        report.published.push(entry)
      } catch (error) {
        report.errors.push({
          blogNumber: post.blogNumber,
          reason: error instanceof Error ? error.message : String(error),
          title,
        })
        // Stop on the first publishing failure so a systematic problem
        // cannot repeat across the remaining blogs.
        break
      }
    }

    report.message = options.dryRun
      ? `Dry run: would publish ${report.planned.length} blog(s).`
      : `Published ${report.published.length} blog(s); ${report.errors.length} error(s).`

    return report
  } finally {
    if (!options.dryRun) {
      globalThis.atticaBlogAutoPublishRunning = false
      const latest = await readState().catch(() => null)
      if (latest) await writeState({ ...latest, lock: undefined })
    }
  }
}
