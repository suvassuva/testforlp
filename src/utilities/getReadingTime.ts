type RichTextNode = {
  children?: RichTextNode[]
  root?: RichTextNode
  text?: string
}

export function getReadingTime(content: unknown) {
  const words = collectText(content as RichTextNode)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length

  return Math.max(1, Math.ceil(words / 220))
}

function collectText(node: RichTextNode | null | undefined): string {
  if (!node || typeof node !== 'object') return ''

  // Payload stores rich text as { root: { children: [...] } }.
  if (node.root && typeof node.root === 'object') return collectText(node.root)

  const ownText = typeof node.text === 'string' ? node.text : ''
  const childText = Array.isArray(node.children) ? node.children.map(collectText).join(' ') : ''

  return `${ownText} ${childText}`
}
