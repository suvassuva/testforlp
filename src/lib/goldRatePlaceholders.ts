// Shared detection for the agency's "live gold rate widget" placeholder text
// that appears in imported blog content (paragraphs or one-cell tables).
// Used both at render time (RichText converters, covering already-published
// posts) and at publish time (blogReview, converting new imports into a real
// GoldRate block).
export const GOLD_RATE_PLACEHOLDER_MARKERS = [
  'live rate widget placeholder',
  'embed live gold rate widget',
  '[embed live',
  'live gold rate widget',
]

export function isGoldRatePlaceholderText(text: string) {
  const normalized = text.toLowerCase()
  return GOLD_RATE_PLACEHOLDER_MARKERS.some((marker) => normalized.includes(marker))
}

// The stale hardcoded rate line the agency puts above the placeholder
// ("Today's IBJA rate: 24K = ₹15,250/g | 22K = ₹13,965/g.") — dropped in
// favour of the live widget.
export const STALE_IBJA_RATE_LINE = /^today'?s\s+ibja\s+rate\b/i
