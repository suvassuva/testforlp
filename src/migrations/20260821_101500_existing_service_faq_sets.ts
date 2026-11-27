import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

import servicePagesJson from '../data/servicePages.json'

type ServiceContentBlock = {
  text: string
  type: string
}

type ServicePage = {
  blocks: ServiceContentBlock[]
  title: string
}

const servicePages = servicePagesJson as Record<string, ServicePage>
const faqHeadingPattern = /frequently asked questions|^faqs?\b/i

export function getServiceFAQSet(slug: string, page: ServicePage) {
  const start = page.blocks.findIndex(
    (block) => block.type === 'h2' && faqHeadingPattern.test(block.text),
  )
  if (start < 0) return null

  const nextHeading = page.blocks.findIndex((block, index) => index > start && block.type === 'h2')
  const section = page.blocks.slice(start + 1, nextHeading < 0 ? page.blocks.length : nextHeading)
  const faqs: { answer: string; question: string }[] = []

  for (let index = 0; index < section.length; index += 1) {
    const block = section[index]
    if (block.type !== 'h3') continue

    const answer: string[] = []
    for (let answerIndex = index + 1; answerIndex < section.length; answerIndex += 1) {
      if (section[answerIndex].type === 'h3') break
      if (section[answerIndex].type === 'p') answer.push(section[answerIndex].text.trim())
    }
    if (block.text.trim() && answer.length) {
      faqs.push({ answer: answer.join('\n\n'), question: block.text.trim() })
    }
  }

  if (!faqs.length) return null
  return {
    enabled: true,
    faqs,
    heading: page.blocks[start].text.trim(),
    kind: 'standard' as const,
    name: `${page.title} FAQs`,
    slug: `${slug}-faqs`,
    targetPaths: [{ path: `/services/${slug}` }],
  }
}

export async function up({ payload }: MigrateUpArgs): Promise<void> {
  for (const [slug, page] of Object.entries(servicePages)) {
    const data = getServiceFAQSet(slug, page)
    if (!data) continue

    const existing = await payload.find({
      collection: 'faq-sets',
      depth: 0,
      limit: 1,
      overrideAccess: true,
      where: { slug: { equals: data.slug } },
    })
    if (existing.docs[0]) {
      await payload.update({
        collection: 'faq-sets',
        id: existing.docs[0].id,
        data,
        depth: 0,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'faq-sets',
        data,
        depth: 0,
        overrideAccess: true,
      })
    }
  }
}

export async function down({ payload }: MigrateDownArgs): Promise<void> {
  const slugs = Object.entries(servicePages)
    .filter(([slug, page]) => slug !== 'sell-gold' && getServiceFAQSet(slug, page))
    .map(([slug]) => `${slug}-faqs`)

  if (!slugs.length) return
  await payload.delete({
    collection: 'faq-sets',
    overrideAccess: true,
    where: { slug: { in: slugs } },
  })
}
