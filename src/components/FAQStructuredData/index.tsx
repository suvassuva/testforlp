import type { FAQTemplateVariables, ResolvedFAQSet } from '@/lib/faqSets.shared'
import { buildFAQPageStructuredData, serializeFAQStructuredData } from '@/lib/faqStructuredData'

export function FAQStructuredData({
  set,
  variables = {},
}: {
  set: ResolvedFAQSet
  variables?: FAQTemplateVariables
}) {
  const schema = buildFAQPageStructuredData(set, variables)
  if (!schema) return null

  return (
    <script
      dangerouslySetInnerHTML={{ __html: serializeFAQStructuredData(schema) }}
      data-faq-set={set.slug}
      type="application/ld+json"
    />
  )
}
