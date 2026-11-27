import type { ReactNode } from 'react'
import { getFAQSetById, getFAQSetsForPath, type FAQTemplateVariables } from '@/lib/faqSets'
import type { FAQBlock as FAQBlockProps } from '@/payload-types'
import { FAQSection } from './Section'

export async function FAQBlock({ faqSet }: FAQBlockProps) {
  const id = typeof faqSet === 'object' ? faqSet.id : faqSet
  const set = await getFAQSetById(id)
  return set ? <FAQSection set={set} /> : null
}

export { FAQSection } from './Section'

export async function FAQSectionsForPath({
  fallback = null,
  path,
  variables = {},
}: {
  fallback?: ReactNode
  path: string
  variables?: FAQTemplateVariables
}) {
  const sets = await getFAQSetsForPath(path).catch(() => [])
  if (!sets.length) return fallback

  return sets.map((set) => <FAQSection key={set.id} set={set} variables={variables} />)
}
