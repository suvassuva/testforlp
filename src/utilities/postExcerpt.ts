// Older posts saved their summary as "<title><first paragraph>" with no space
// in between (the Google Doc's title heading was included). Show the summary
// without that repeated title.
export function postExcerpt(excerpt: string | null | undefined, title: string | null | undefined) {
  const text = String(excerpt || '').trim()
  const heading = String(title || '').trim()
  if (!text || !heading) return text

  const comparable = (value: string) => value.replace(/\s+/g, ' ').toLowerCase()
  if (!comparable(text).startsWith(comparable(heading))) return text

  // Walk past the title in the original text, tolerating whitespace differences.
  let index = 0
  let matched = 0
  const target = comparable(heading)
  while (index < text.length && matched < target.length) {
    const char = text[index].toLowerCase()
    if (/\s/.test(char)) {
      if (target[matched] === ' ') matched++
      while (index < text.length && /\s/.test(text[index])) index++
      continue
    }
    if (char !== target[matched]) return text
    matched++
    index++
  }

  const rest = text.slice(index).replace(/^[\s:–—-]+/, '').trim()
  return rest.length >= 40 ? rest : text
}
