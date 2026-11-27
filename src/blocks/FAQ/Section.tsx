import type { FAQBlock as FAQBlockProps, FaqSet } from '@/payload-types'
import { FAQStructuredData } from '@/components/FAQStructuredData'
import {
  resolveFAQVariables,
  type FAQTemplateVariables,
  type ResolvedFAQSet,
} from '@/lib/faqSets.shared'

type FAQSectionProps = {
  className?: string
  set: ResolvedFAQSet
  variables?: FAQTemplateVariables
}

export function FAQSection({ className = '', set, variables = {} }: FAQSectionProps) {
  const resolved = resolveFAQVariables(set, variables)

  return (
    <>
      <FAQStructuredData set={resolved} />
      <section className={`bg-[#f3f1ed] py-14 md:py-20 ${className}`.trim()}>
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">FAQs</p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
              {resolved.heading}
            </h2>
          </div>
          <div className="mx-auto mt-9 grid max-w-5xl gap-3 md:grid-cols-2">
            {resolved.faqs.map((faq, index) => (
              <details className="group bg-white px-5 py-5" key={`${faq.question}-${index}`}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-sm font-bold text-neutral-950">
                  {faq.question}
                  <span
                    aria-hidden="true"
                    className="text-xl text-[#9f0d14] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-neutral-600">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

function resolvedSetFromDocument(value: FaqSet): ResolvedFAQSet | null {
  const faqs = value.faqs.flatMap((faq) => {
    const question = faq.question.trim()
    const answer = faq.answer.trim()
    return question && answer ? [{ answer, question }] : []
  })
  if (!value.enabled || !faqs.length) return null

  return {
    faqs,
    heading: value.heading,
    id: value.id,
    kind: value.kind,
    name: value.name,
    slug: value.slug,
  }
}

export function FAQInlineBlock({ faqSet }: FAQBlockProps) {
  if (!faqSet || typeof faqSet !== 'object') return null
  const set = resolvedSetFromDocument(faqSet)
  return set ? <FAQSection set={set} /> : null
}
