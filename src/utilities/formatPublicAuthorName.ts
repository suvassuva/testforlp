const INTERNAL_AUTHOR_NAMES = new Set(['atticagoldcompany@admin'])

export function formatPublicAuthorName(author?: string | null) {
  const name = author?.trim() || ''
  return INTERNAL_AUTHOR_NAMES.has(name.toLowerCase()) ? 'Attica Gold Team' : name
}
