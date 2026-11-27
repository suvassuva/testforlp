export type FAQEntry = {
  answer: string
  question: string
}

export type FAQTemplateVariables = Partial<
  Record<
    'address' | 'area' | 'branch' | 'branchId' | 'city' | 'pincode' | 'state' | 'timings',
    string
  >
>

export type ResolvedFAQSet = {
  faqs: FAQEntry[]
  heading: string
  id: number | string
  kind: 'branch-template' | 'standard'
  name: string
  slug: string
}

export const FAQ_PAGE_PATH = '/faq'

export function normalizeTargetPath(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (trimmed === '/') return '/'
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}`
}

export function assignFAQPagePath(paths: string[]) {
  return [
    ...new Set([...paths.map(normalizeTargetPath).filter(Boolean), FAQ_PAGE_PATH]),
  ]
}

function interpolateFAQText(value: string, variables: FAQTemplateVariables) {
  return value.replace(/\{\{\s*([a-zA-Z]+)\s*\}\}/g, (match, key: string) => {
    const replacement = variables[key as keyof FAQTemplateVariables]
    return replacement?.trim() || match
  })
}

export function resolveFAQVariables(
  set: ResolvedFAQSet,
  variables: FAQTemplateVariables = {},
): ResolvedFAQSet {
  return {
    ...set,
    heading: interpolateFAQText(set.heading, variables),
    faqs: set.faqs.map((faq) => ({
      answer: interpolateFAQText(faq.answer, variables),
      question: interpolateFAQText(faq.question, variables),
    })),
  }
}
