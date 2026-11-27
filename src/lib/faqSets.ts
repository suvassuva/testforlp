import configPromise from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload, type Where } from 'payload'

import type { FaqSet } from '@/payload-types'
import {
  normalizeTargetPath,
  resolveFAQVariables,
  type FAQTemplateVariables,
  type ResolvedFAQSet,
} from './faqSets.shared'

export {
  assignFAQPagePath,
  FAQ_PAGE_PATH,
  normalizeTargetPath,
  type FAQEntry,
  type FAQTemplateVariables,
  type ResolvedFAQSet,
} from './faqSets.shared'

export const DEFAULT_BRANCH_FAQ_TEMPLATE: Omit<ResolvedFAQSet, 'id'> = {
  faqs: [
    {
      question: 'What documents are required to sell gold in {{branch}}?',
      answer:
        'Carry a valid government identity document such as Aadhaar, PAN, or voter ID. Purchase bills are generally not mandatory for inherited or older jewellery.',
    },
    {
      question: 'Can I sell broken or damaged jewellery?',
      answer:
        'Yes. Valuation is primarily based on tested purity and weight, so broken, damaged, or outdated ornaments can still be evaluated.',
    },
    {
      question: 'How is gold purity tested?',
      answer:
        'Attica uses German XRF technology for accurate, non-destructive purity testing. The jewellery remains intact and the result is displayed openly.',
    },
    {
      question: 'How quickly will I receive payment?',
      answer:
        'Payment is completed immediately after you accept the valuation. Available methods generally include cash, UPI, and bank transfer.',
    },
    {
      question: 'Can Attica help release pledged gold?',
      answer:
        'Yes. The branch team can explain the pledged-gold release process and assist with evaluating the jewellery after it is released.',
    },
    {
      question: 'Do I have to accept the valuation?',
      answer:
        'No. The evaluation and offer are explained first, and you decide whether you would like to proceed with the sale.',
    },
  ],
  heading: 'Questions about selling gold in {{branch}}',
  kind: 'branch-template',
  name: 'Default branch FAQs',
  slug: 'default-branch-faqs',
}

function normalizeFAQSet(value: FaqSet): ResolvedFAQSet | null {
  const faqs = (value.faqs || []).flatMap((faq) => {
    const question = faq.question?.trim()
    const answer = faq.answer?.trim()
    return question && answer ? [{ answer, question }] : []
  })

  if (!value.enabled || !faqs.length) return null

  return {
    faqs,
    heading: value.heading.trim(),
    id: value.id,
    kind: value.kind,
    name: value.name,
    slug: value.slug,
  }
}

async function findFAQSets(where: Where) {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'faq-sets',
    depth: 0,
    limit: 100,
    overrideAccess: true,
    pagination: false,
    where,
  })

  return result.docs.flatMap((set) => {
    const normalized = normalizeFAQSet(set)
    return normalized ? [normalized] : []
  })
}

export async function getFAQSetById(id: number | string) {
  const sets = await findFAQSets({ id: { equals: id } })
  return sets[0] || null
}

export async function getFAQSetsForPathFresh(path: string) {
  return findFAQSets({ 'targetPaths.path': { equals: normalizeTargetPath(path) } })
}

export const getFAQSetsForPath = unstable_cache(
  getFAQSetsForPathFresh,
  ['faq-sets-by-path'],
  { revalidate: 300, tags: ['faq-sets'] },
)

export const getBranchFAQTemplate = unstable_cache(
  async () => {
    const sets = await findFAQSets({ kind: { equals: 'branch-template' } })
    return sets[0] || null
  },
  ['branch-faq-template'],
  { revalidate: 300, tags: ['faq-sets'] },
)

export function applyFAQVariables(set: ResolvedFAQSet, variables: FAQTemplateVariables) {
  return resolveFAQVariables(set, variables)
}
