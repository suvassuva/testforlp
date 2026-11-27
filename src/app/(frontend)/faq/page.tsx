import type { Metadata } from 'next'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { FAQStructuredData } from '@/components/FAQStructuredData'
import { FAQ_PAGE_PATH, getFAQSetsForPathFresh } from '@/lib/faqSets'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'

export const dynamic = 'force-dynamic'

export default async function FAQPage() {
  const sets = await getFAQSetsForPathFresh(FAQ_PAGE_PATH)

  return (
    <main className="bg-white text-[#27211f]">
      <StaticSeoScripts path={FAQ_PAGE_PATH} />
      {sets.map((set) => (
        <FAQStructuredData key={set.id} set={set} />
      ))}

      <section className="container pt-8 md:pt-12">
        <div className="relative overflow-hidden rounded-3xl bg-[#b71920] px-7 py-14 text-white md:px-14 md:py-20">
          <div className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full border-[44px] border-white/10" />
          <div className="pointer-events-none absolute -left-28 bottom-[-160px] h-96 w-96 rounded-full bg-[#8e0b10]/45" />
          <div className="relative max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffd17b]">
              Help centre
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-cormorant-garamond)] text-5xl font-semibold leading-[0.95] md:text-6xl">
              Frequently Asked Questions
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-red-100">
              Answers to the most common questions about selling gold, purity testing, payments,
              and visiting an Attica Gold Company branch.
            </p>
          </div>
        </div>
      </section>

      <section className="container py-12 md:py-16">
        {sets.length > 0 ? (
          <div className="mx-auto max-w-3xl space-y-14">
            {sets.map((set) => (
              <div key={set.id}>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-950 md:text-3xl">
                  {set.heading}
                </h2>
                <div className="mt-6 divide-y divide-neutral-200">
                  {set.faqs.map((faq, index) => (
                    <details className="group py-5" key={`${set.id}-${index}`}>
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-base font-semibold text-neutral-950">
                        {faq.question}
                        <span
                          aria-hidden="true"
                          className="mt-0.5 shrink-0 text-xl leading-none text-[#9f0d14] transition-transform group-open:rotate-45"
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
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl py-10 text-center">
            <h2 className="text-xl font-bold text-[#b71920]">No FAQs published yet</h2>
            <p className="mt-2 text-sm text-neutral-500">
              Assign an FAQ set to the <code>/faq</code> path in the FAQ Library to populate this
              page.
            </p>
          </div>
        )}
      </section>
    </main>
  )
}

const fallbackMetadata: Metadata = {
  title: 'Frequently Asked Questions | Attica Gold Company',
  description:
    'Answers to common questions about selling gold, German XRF purity testing, instant payment, pledged gold release, and visiting an Attica Gold Company branch.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata(FAQ_PAGE_PATH, fallbackMetadata)
}
