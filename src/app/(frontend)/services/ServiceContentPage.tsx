import type { Metadata } from 'next'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { FAQSection } from '@/blocks/FAQ/Component'
import { BlogInsights } from '@/components/BlogInsights'
import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import servicePagesJson from '@/data/servicePages.json'
import { getRecommendedPosts } from '@/lib/recommendedPosts'
import { getFAQSetsForPath } from '@/lib/faqSets'
import { ArrowRight, BadgeIndianRupee, MapPin, Plus } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

type ContentBlock = {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'li'
  text: string
}

type ServicePageData = {
  blocks: ContentBlock[]
  description: string
  seoTitle: string
  slug: string
  sourceUrl: string
  title: string
}

type ContentSection = {
  blocks: ContentBlock[]
  heading: string
}

export type ServiceSearchParams = Promise<{
  contact?: string
}>

const servicePages = servicePagesJson as Record<string, ServicePageData>

export function usesManagedFAQOnly(slug: string) {
  return slug === 'sell-gold'
}

function getPage(slug: string) {
  const page = servicePages[slug]
  if (!page) throw new Error(`Missing service content for ${slug}`)
  return page
}

function serviceBreadcrumbLabel(slug: string) {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function brandedPageTitle(title: string) {
  const serviceTitle = title
    .replace(/\s*(?:\||-)\s*attica gold company/gi, '')
    .replace(/attica gold company\s*(?:\||-)\s*/gi, '')
    .trim()

  return `Attica Gold Company | ${serviceTitle}`
}

function splitPage(blocks: ContentBlock[]) {
  const firstSectionIndex = blocks.findIndex((block) => block.type === 'h2')
  const introduction = blocks
    .slice(0, firstSectionIndex === -1 ? blocks.length : firstSectionIndex)
    .filter((block) => block.type === 'p')
  const sections: ContentSection[] = []

  for (const block of blocks.slice(firstSectionIndex === -1 ? blocks.length : firstSectionIndex)) {
    if (block.type === 'h2') {
      sections.push({ blocks: [], heading: block.text })
    } else if (sections.length) {
      sections[sections.length - 1].blocks.push(block)
    }
  }

  return { introduction, sections }
}

function ContentFlow({ blocks, inverse = false }: { blocks: ContentBlock[]; inverse?: boolean }) {
  const content: React.ReactNode[] = []

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index]
    if (block.type === 'li') {
      const items: ContentBlock[] = []
      while (blocks[index]?.type === 'li') {
        items.push(blocks[index])
        index += 1
      }
      index -= 1
      content.push(
        <ul className="space-y-3 pl-5" key={`list-${index}`}>
          {items.map((item, itemIndex) => (
            <li
              className={`list-disc pl-2 text-sm leading-7 md:text-base ${inverse ? 'text-white/90 marker:text-[#ffd675]' : 'text-neutral-700 marker:text-[#a80e15]'}`}
              key={`${item.text}-${itemIndex}`}
            >
              {item.text}
            </li>
          ))}
        </ul>,
      )
      continue
    }

    if (block.type === 'h3') {
      content.push(
        <h3
          className={`pt-3 text-xl font-bold leading-snug md:text-2xl ${inverse ? 'text-white' : 'text-neutral-950'}`}
          key={`${block.type}-${index}`}
        >
          {block.text}
        </h3>,
      )
      continue
    }

    content.push(
      <p
        className={`text-sm leading-7 md:text-base md:leading-8 ${inverse ? 'text-white/90' : 'text-neutral-700'}`}
        key={`${block.type}-${index}`}
      >
        {block.text}
      </p>,
    )
  }

  return <div className="space-y-5">{content}</div>
}

function FaqSection({ section }: { section: ContentSection }) {
  const items: Array<{ answer: ContentBlock[]; question: string }> = []

  for (const block of section.blocks) {
    if (block.type === 'h3') {
      items.push({ answer: [], question: block.text })
    } else if (items.length) {
      items[items.length - 1].answer.push(block)
    }
  }

  return (
    <section className="bg-white py-14 md:py-20">
      <div className="container">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
            Helpful answers
          </p>
          <h2 className="mt-3 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
            {section.heading}
          </h2>
          <div className="mt-9 space-y-3">
            {items.map((item) => (
              <details className="group bg-[#fff8ef] px-5 py-4 sm:px-7" key={item.question}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-bold leading-6 text-neutral-950">
                  {item.question}
                  <Plus className="h-5 w-5 shrink-0 text-[#a80e15] transition-transform group-open:rotate-45" />
                </summary>
                <div className="mt-4 pr-8">
                  <ContentFlow blocks={item.answer} />
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function ContactSection({ page, section }: { page: ServicePageData; section: ContentSection }) {
  const contactId = `${page.slug}-contact`
  return (
    <section className="bg-[#a80e15] py-14 text-white md:py-20" id={contactId}>
      <div className="container grid items-start gap-10 lg:grid-cols-[1fr_390px] lg:gap-16">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffd675]">
            Talk to Attica
          </p>
          <h2 className="mt-3 text-3xl font-bold leading-tight text-white md:text-5xl">
            {section.heading}
          </h2>
          <div className="mt-7">
            <ContentFlow blocks={section.blocks} inverse />
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              className="inline-flex h-11 items-center gap-2 rounded-md bg-[#e5ad42] px-5 text-sm font-bold text-[#351707]"
              href="/online-gold-rate"
            >
              <BadgeIndianRupee className="h-4 w-4" /> Check Live Gold Rate
            </Link>
            <Link
              className="inline-flex h-11 items-center gap-2 rounded-md bg-white px-5 text-sm font-bold text-[#8f0d13]"
              href="/branches"
            >
              <MapPin className="h-4 w-4" /> Find Nearest Branch
            </Link>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd675]">
            Request a callback
          </p>
          <h3 className="mb-2 text-2xl font-bold text-white">Get an exact valuation</h3>
          <ValuationLeadForm
            formName="Service Page"
            redirectTo={`/services/${page.slug}#${contactId}`}
            variant="dark"
          />
        </div>
      </div>
    </section>
  )
}

export async function ServiceContentPage({
  slug,
}: {
  searchParams?: ServiceSearchParams
  slug: string
}) {
  const page = getPage(slug)
  const { introduction, sections } = splitPage(page.blocks)
  const pagePath = `/services/${slug}`
  const [insights, assignedFAQSets] = await Promise.all([
    getRecommendedPosts(),
    getFAQSetsForPath(pagePath).catch(() => []),
  ])

  return (
    <main className="bg-white text-[#27211f]">
      <StaticSeoScripts path={`/services/${slug}`} />
      <section className="overflow-hidden bg-[#fff8ef]">
        <div className="container grid items-center gap-10 pt-10 lg:grid-cols-[1.08fr_0.92fr] lg:pt-14">
          <div className="pb-12 lg:pb-16">
            <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#a80e15]">
              <Link href="/">Home</Link> <span aria-hidden="true">/</span>{' '}
              <Link href="/services">Services</Link> <span aria-hidden="true">/</span>{' '}
              <span aria-current="page" className="text-neutral-600">
                {serviceBreadcrumbLabel(slug)}
              </span>
            </nav>
            <h1 className="mt-5 max-w-4xl text-4xl font-bold leading-[1.06] tracking-[-0.035em] text-neutral-950 md:text-6xl">
              {page.title}
            </h1>
            <div className="mt-6 max-w-3xl space-y-4">
              {introduction.map((block, index) => (
                <p
                  className="text-sm leading-7 text-neutral-600 md:text-base"
                  key={`${block.text}-${index}`}
                >
                  {block.text}
                </p>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                className="inline-flex h-11 items-center gap-2 rounded-md bg-[#a80e15] px-6 text-sm font-bold text-white"
                href={`#${slug}-contact`}
              >
                Get Gold Valuation <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                className="inline-flex h-11 items-center gap-2 rounded-md bg-[#e5ad42] px-6 text-sm font-bold text-[#351707]"
                href="/branches"
              >
                Find Nearest Branch <MapPin className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="relative min-h-[390px] self-end sm:min-h-[470px] lg:min-h-[560px]">
            <div className="absolute inset-x-0 bottom-0 h-[78%] bg-[#e5ad42]" />
            <Image
              alt={`Attica Gold Company specialist for ${page.title}`}
              className="object-contain object-bottom"
              fill
              priority
              sizes="(min-width: 1024px) 44vw, 100vw"
              src="/images/best-place-to-sell-gold.webp"
            />
          </div>
        </div>
      </section>

      {sections.map((section, index) => {
        if (/frequently asked questions|^faqs?\b/i.test(section.heading)) {
          return assignedFAQSets.length ? (
            assignedFAQSets.map((set) => <FAQSection key={set.id} set={set} />)
          ) : usesManagedFAQOnly(slug) ? null : (
            <FaqSection key={section.heading} section={section} />
          )
        }
        if (/^(contact|ready to)/i.test(section.heading)) {
          return <ContactSection key={section.heading} page={page} section={section} />
        }
        if (/read our latest blogs/i.test(section.heading)) {
          return (
            <section className="bg-[#fff8ef] py-14 md:py-20" key={section.heading}>
              <div className="container">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
                  From our blog
                </p>
                <h2 className="mt-3 text-3xl font-bold text-neutral-950 md:text-4xl">
                  {section.heading}
                </h2>
                <div className="mt-9">
                  <BlogInsights posts={insights} />
                </div>
              </div>
            </section>
          )
        }
        return (
          <section
            className={index % 2 === 0 ? 'bg-white py-14 md:py-20' : 'bg-[#fff8ef] py-14 md:py-20'}
            key={section.heading}
          >
            <div className="container">
              <div className="mx-auto max-w-5xl lg:grid lg:grid-cols-[0.34fr_0.66fr] lg:gap-16">
                <h2 className="text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
                  {section.heading}
                </h2>
                <div className="mt-7 lg:mt-0">
                  <ContentFlow blocks={section.blocks} />
                </div>
              </div>
            </div>
          </section>
        )
      })}
    </main>
  )
}

export function servicePageMetadata(slug: string): Metadata {
  const page = getPage(slug)
  return {
    alternates: { canonical: `/services/${slug}/` },
    description: page.description,
    title: brandedPageTitle(page.seoTitle),
  }
}
