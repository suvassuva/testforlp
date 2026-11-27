import { JSDOM } from 'jsdom'

import { isGoldRatePlaceholderText } from './goldRatePlaceholders'

// Rule-based clean-up of the agency's articles before they are published:
// removes the most recognisable signs of AI-written text without changing
// facts, numbers, links, headings, tables or the closing call-to-action.
//
// Only text inside prose blocks (<p> and <li> outside tables) is touched,
// and only text nodes are rewritten, so inline links and bold text survive.

export type HumanizeReport = {
  deleted: number
  edited: number
  html: string
  rejected: Array<{ id: number; reason: string }>
  sent: number
}

const PHONE_PATTERN = /(\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b|\b1800[\s-]?\d{3}[\s-]?\d{3,4}\b/

// A whole paragraph that only states a fixed "today's" price or an update
// date goes stale; the page already shows the live rate widget.
const STALE_RATE_BLOCK =
  /^(today'?s|current|latest)\b[^.]{0,60}\b(rate|price)\b[^.]*₹\s?[\d,]+[^.]*\.?(\s+here is what[^.]*\.)?$/i
const STALE_DATE_BLOCK = /^(last\s+updated|updated\s+on)\b[:\s]+[a-z]+\s+\d{4}\.?$/i

type Rule = [RegExp, string]

// Sentence-opening filler that adds nothing. Removed, and the next word is
// capitalised.
const LEAD_INS: RegExp[] = [
  /\bIt(?:'s| is) (?:important|worth|crucial) (?:to note|noting|to remember|to understand) that\s+/gi,
  /\bIt(?:'s| is) worth (?:noting|mentioning) that\s+/gi,
  /\bIn today'?s (?:fast-paced|ever-changing|dynamic|modern) (?:world|market|economy),?\s+/gi,
  /\bIn conclusion,\s+/gi,
  /\bTo sum (?:it )?up,\s+/gi,
  /\bAll in all,\s+/gi,
  /\bUltimately,\s+/gi,
  /\bRest assured,?\s+/gi,
  /\bNeedless to say,\s+/gi,
]

// Word swaps for vocabulary that reads as machine-written. Each keeps the
// meaning; case of the first letter is preserved.
const WORD_SWAPS: Rule[] = [
  [/\bdelve into\b/gi, 'look at'],
  [/\bdelves into\b/gi, 'looks at'],
  [/\bdelving into\b/gi, 'looking at'],
  [/\bcrucial\b/gi, 'important'],
  [/\bpivotal\b/gi, 'key'],
  [/\bcomprehensive\b/gi, 'complete'],
  [/\bseamless(ly)?\b/gi, 'smooth$1'],
  [/\brobust\b/gi, 'strong'],
  [/\bleverag(e|es|ing)\b/gi, 'us$1'],
  [/\butili[sz](e|es|ing)\b/gi, 'us$1'],
  [/\bembark on\b/gi, 'start'],
  [/\bfoster\b/gi, 'build'],
  [/\bin the realm of\b/gi, 'in'],
  [/\ba testament to\b/gi, 'proof of'],
  [/\bhassle-free\b/gi, 'simple'],
  [/\bgame-changer\b/gi, 'big change'],
  [/\bMoreover,\s/g, 'Also, '],
  [/\bFurthermore,\s/g, 'Also, '],
  [/\bAdditionally,\s/g, 'Also, '],
  [/\bnavigat(e|es|ing) the (?:process|complexities|world) of\b/gi, 'handl$1'],
]

function matchCase(original: string, replacement: string) {
  if (!replacement) return replacement
  return original[0] === original[0].toUpperCase()
    ? replacement[0].toUpperCase() + replacement.slice(1)
    : replacement
}

function capitaliseSentenceStarts(text: string) {
  return text
    .replace(/^(\s*)([a-z])/, (_, space: string, letter: string) => space + letter.toUpperCase())
    .replace(/([.!?]\s+)([a-z])/g, (_, stop: string, letter: string) => stop + letter.toUpperCase())
}

/**
 * Replaces dashes used to join clauses (" — ", " – ", " - "). A full stop is
 * used when the next part reads as a new sentence, a comma otherwise.
 * Unspaced dashes (hyphenated words, ranges such as ₹100–₹400) are kept.
 */
function replaceClauseDashes(text: string) {
  return text.replace(/(\S?)\s+[—–-]\s+(\S)/g, (match, previous: string, next: string) => {
    // "₹100 - ₹400", "10 - 12 grams": a numeric range, keep it as a range.
    if (/[\d%]/.test(previous) && /[\d₹]/.test(next)) return `${previous}–${next}`
    return /[A-Z]/.test(next) ? `${previous}. ${next}` : `${previous}, ${next}`
  })
}

function cleanText(text: string) {
  let result = text
  for (const pattern of LEAD_INS) result = result.replace(pattern, '')
  for (const [pattern, replacement] of WORD_SWAPS) {
    result = result.replace(pattern, (match, ...groups) => {
      const filled = replacement.replace(/\$(\d)/g, (_, index: string) =>
        String(groups[Number(index) - 1] ?? ''),
      )
      return matchCase(match, filled)
    })
  }
  result = replaceClauseDashes(result)
  return result
}

function plain(text: string) {
  return text.replace(/\s+/g, ' ').trim()
}

/** Prose blocks that are safe to edit; everything else is left untouched. */
function editableBlocks(document: Document) {
  // The closing CTA is detected by its wording ("Ready to sell your gold?")
  // plus up to three following elements; leave that run exactly as written.
  const ctaRun = new Set<Element>()
  for (const element of Array.from(document.body.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6, div'))) {
    if (!/ready to sell your gold/i.test(element.textContent || '')) continue
    let current: Element | null = element
    for (let step = 0; current && step < 4; step++) {
      ctaRun.add(current)
      current.querySelectorAll('p, li').forEach((child) => ctaRun.add(child))
      current = current.nextElementSibling
    }
  }

  return Array.from(document.body.querySelectorAll('p, li')).filter((element) => {
    if (ctaRun.has(element)) return false
    if (element.closest('table, [data-blog-cta], [data-gold-rate], h1, h2, h3, h4, h5, h6')) return false
    if (element.querySelector('p, li, ul, ol, table, img')) return false
    const text = plain(element.textContent || '')
    if (!text) return false
    if (PHONE_PATTERN.test(text)) return false
    if (isGoldRatePlaceholderText(text)) return false
    if (/CTA_PLACEHOLDER|TABLE_PLACEHOLDER/.test(text)) return false
    return true
  })
}

function numberTokens(text: string) {
  return (text.match(/\d+(?:[.,]\d+)*/g) || []).map((token) => token.replace(/,/g, '')).sort()
}

function textNodes(element: Element) {
  const walker = element.ownerDocument.createTreeWalker(element, 4 /* NodeFilter.SHOW_TEXT */)
  const nodes: Text[] = []
  for (let node = walker.nextNode(); node; node = walker.nextNode()) nodes.push(node as Text)
  return nodes
}

export async function humanizeBlogHTML(input: { html: string; title: string }): Promise<HumanizeReport> {
  const dom = new JSDOM(`<body>${input.html}</body>`)
  const document = dom.window.document
  const blocks = editableBlocks(document)
  const report: HumanizeReport = { deleted: 0, edited: 0, html: input.html, rejected: [], sent: blocks.length }

  blocks.forEach((element, id) => {
    const before = plain(element.textContent || '')

    if (STALE_RATE_BLOCK.test(before) || STALE_DATE_BLOCK.test(before)) {
      element.remove()
      report.deleted++
      return
    }

    const originalHTML = element.innerHTML
    const nodes = textNodes(element)
    nodes.forEach((node, index) => {
      let value = cleanText(node.data)
      if (index === 0) value = capitaliseSentenceStarts(value)
      else value = value.replace(/([.!?]\s+)([a-z])/g, (_, stop: string, letter: string) => stop + letter.toUpperCase())
      if (value !== node.data) node.data = value
    })

    const after = plain(element.textContent || '')
    if (after === before) return

    // Safety net: never lose or change a number, and never shrink a block
    // to almost nothing.
    if (numberTokens(before).join('|') !== numberTokens(after).join('|') || after.length < before.length * 0.6) {
      element.innerHTML = originalHTML
      report.rejected.push({ id, reason: 'change would alter numbers or remove too much' })
      return
    }

    report.edited++
  })

  report.html = document.body.innerHTML
  return report
}

// Counts the dash-joined clauses and stock phrases that most often give AI
// writing away. Used to report before/after and to hold back heavy cases.
export function aiTellCount(html: string) {
  const text = plain(new JSDOM(`<body>${html}</body>`).window.document.body.textContent || '')
  const dashes = (text.match(/—| – | - /g) || []).length
  const phrases = (
    text.match(
      /\b(delve|crucial|pivotal|navigat\w+ the|landscape|comprehensive|seamless|robust|elevate|unlock|leverage|tapestry|realm|game-changer|rest assured|it'?s important to note|when it comes to|in conclusion|the bottom line|here is what|let'?s (look|explore|dive)|not just\b[^.]{0,40}\bbut)\b/gi,
    ) || []
  ).length
  return { dashes, phrases }
}
