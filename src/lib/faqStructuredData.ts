import {
  resolveFAQVariables,
  type FAQTemplateVariables,
  type ResolvedFAQSet,
} from './faqSets.shared'

export function buildFAQPageStructuredData(
  set: ResolvedFAQSet,
  variables: FAQTemplateVariables = {},
) {
  const resolved = resolveFAQVariables(set, variables)
  const mainEntity = resolved.faqs.flatMap((faq) => {
    const question = faq.question.trim()
    const answer = faq.answer.trim()
    if (!question || !answer) return []

    return [
      {
        '@type': 'Question',
        acceptedAnswer: {
          '@type': 'Answer',
          text: answer,
        },
        name: question,
      },
    ]
  })

  if (!mainEntity.length) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity,
  }
}

export function serializeFAQStructuredData(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
