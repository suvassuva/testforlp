// Pure selection rules for the daily blog auto-publisher. Kept free of
// Payload/Next imports so the rules can be unit tested in isolation.

export type AutoPublishSheetPost = {
  blogNumber: number
  contentLink: string
  id: string
  markerType: 'BLOG' | 'PAGE'
  slug: string
  title: string
  uploadMarked: boolean
}

export type ExistingSitePost = {
  slug: string
  title: string
}

export type AutoPublishSkip = {
  blogNumber: number
  reason: string
  title: string
}

const STOPWORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'at',
  'by',
  'can',
  'do',
  'for',
  'from',
  'how',
  'in',
  'india',
  'is',
  'it',
  'of',
  'on',
  'or',
  'the',
  'to',
  'vs',
  'what',
  'when',
  'where',
  'which',
  'why',
  'with',
  'you',
  'your',
])

export function normalizeSlug(value: string) {
  let result = String(value || '').trim()

  try {
    if (/^https?:\/\//i.test(result)) result = new URL(result).pathname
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

export function titleTokens(value: string) {
  return new Set(
    String(value || '')
      .toLowerCase()
      .replace(/&/g, ' and ')
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 1 && !STOPWORDS.has(word)),
  )
}

export function normalizedTitle(value: string) {
  return [...titleTokens(value)].join(' ')
}

// Share of the smaller token set that also appears in the other one.
export function titleOverlap(left: string, right: string) {
  const a = titleTokens(left)
  const b = titleTokens(right)
  if (!a.size || !b.size) return 0

  let shared = 0
  for (const word of a) if (b.has(word)) shared++

  return shared / Math.min(a.size, b.size)
}

// Words that tell one article apart from a near-identical one built from the
// same template: numbers ("169 gram" vs "195 gram") and rare words such as
// city names ("Guntur Gold Rate Today" vs "Kadapa Gold Rate Today").
export type DistinctWordCheck = (word: string) => boolean

const NUMBER_WORD = /^\d+[a-z]{0,2}$/

function numberTokens(value: string) {
  return new Set(
    String(value || '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      // Years ("2026") mark a refresh of the same topic, not a new article.
      .filter((word) => /^\d+$/.test(word) && !/^20\d\d$/.test(word)),
  )
}

/** Words used in at most `maxTitles` of the given titles count as rare. */
export function rareWordCheck(titles: string[], maxTitles = 4): DistinctWordCheck {
  const counts = new Map<string, number>()
  for (const title of titles) {
    for (const word of titleTokens(title)) counts.set(word, (counts.get(word) || 0) + 1)
  }
  return (word) => (counts.get(word) || 0) <= maxTitles
}

// A title is treated as a possible duplicate when nearly all of the words of
// the shorter title appear in the other and both titles are of similar size.
// Two titles that each carry their own number or rare word (one template,
// different city or weight) are different articles.
// False positives only cause a skip (safe); false negatives risk a duplicate.
export function looksLikeSameArticle(left: string, right: string, isRare?: DistinctWordCheck) {
  const a = titleTokens(left)
  const b = titleTokens(right)
  if (!a.size || !b.size) return false
  if (normalizedTitle(left) === normalizedTitle(right)) return true

  const numbersA = numberTokens(left)
  const numbersB = numberTokens(right)
  const distinct = (own: Set<string>, other: Set<string>, ownNumbers: Set<string>, otherNumbers: Set<string>) =>
    [...ownNumbers].some((number) => !otherNumbers.has(number)) ||
    [...own].some(
      (word) =>
        !other.has(word) &&
        !/^20\d\d$/.test(word) &&
        (NUMBER_WORD.test(word) || Boolean(isRare?.(word))),
    )
  if (distinct(a, b, numbersA, numbersB) && distinct(b, a, numbersB, numbersA)) return false

  const sizeRatio = Math.min(a.size, b.size) / Math.max(a.size, b.size)
  return sizeRatio >= 0.6 && titleOverlap(left, right) >= 0.85
}

export function findExistingMatch(
  candidate: { slug: string; title: string },
  existing: ExistingSitePost[],
  isRare?: DistinctWordCheck,
) {
  const slug = normalizeSlug(candidate.slug)

  for (const post of existing) {
    if (slug && normalizeSlug(post.slug) === slug) {
      return { post, reason: `slug "${slug}" is already used on the site` }
    }
  }

  for (const post of existing) {
    if (looksLikeSameArticle(candidate.title, post.title, isRare)) {
      return { post, reason: `looks like the existing post "${post.title}" (/${post.slug}/)` }
    }
  }

  return null
}

export function selectAutoPublishCandidates<T extends AutoPublishSheetPost>(input: {
  existing: ExistingSitePost[]
  limit: number
  posts: T[]
  startAt: number
}) {
  const skipped: AutoPublishSkip[] = []
  const eligible: T[] = []
  const isRare = rareWordCheck([
    ...input.existing.map((post) => post.title),
    ...input.posts.map((post) => post.title),
  ])
  const seenNumbers = new Set<number>()

  const ordered = [...input.posts].sort((left, right) => left.blogNumber - right.blogNumber)

  for (const post of ordered) {
    if (post.markerType !== 'BLOG') continue
    if (post.blogNumber < input.startAt) continue
    if (post.uploadMarked) continue

    const skip = (reason: string) =>
      skipped.push({ blogNumber: post.blogNumber, reason, title: post.title })

    if (seenNumbers.has(post.blogNumber)) {
      skip('the blog number appears more than once in the sheet')
      continue
    }
    seenNumbers.add(post.blogNumber)

    if (!post.contentLink || !/^https:\/\/docs\.google\.com\/document\//.test(post.contentLink)) {
      skip('no Google Doc is linked in the Content cell')
      continue
    }

    if (!post.title.trim() || !normalizeSlug(post.slug)) {
      skip('the title or URL slug is empty in the sheet')
      continue
    }

    const match = findExistingMatch(post, input.existing, isRare)
    if (match) {
      skip(`already on the site: ${match.reason}`)
      continue
    }

    eligible.push(post)
  }

  return { eligible, isRare, skipped }
}

/** Calendar date in India (the business's time zone), e.g. "2026-11-17". */
export function indiaDate(now: Date) {
  return new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  }).format(now)
}
