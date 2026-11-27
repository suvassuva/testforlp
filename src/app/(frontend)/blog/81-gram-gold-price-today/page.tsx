import type { Metadata } from 'next'

import { BlogValuationForm } from '@/components/BlogValuationForm'
import { PublicPostPage } from '@/components/PublicPostPage'
import { goldPriceArticle as article } from '@/data/staticBlog'
import { getPostCanonicalURL } from '@/lib/articleStructuredData'
import { queryPostBySlug } from '@/lib/queryPostBySlug'
import { getUserFormProfile } from '@/lib/userFormProfile'
import { generateMeta } from '@/utilities/generateMeta'
import { BadgeIndianRupee, CheckCircle2 } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { draftMode } from 'next/headers'
import { Suspense } from 'react'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const staticMetadata: Metadata = {
  alternates: { canonical: '/blogs/81-gram-gold-price-today/' },
  title: article.title,
  description: article.description,
  openGraph: {
    title: article.title,
    description: article.description,
    images: [{ url: article.image.url, alt: article.image.alt }],
    type: 'article',
  },
}

export async function generateMetadata(): Promise<Metadata> {
  const post = await queryPostBySlug({ slug: article.slug })
  return post
    ? generateMeta({ canonicalURL: getPostCanonicalURL(post), doc: post })
    : staticMetadata
}

export default async function GoldPriceArticle() {
  const post = await queryPostBySlug({ slug: article.slug })
  if (post) {
    const { isEnabled: draft } = await draftMode()
    return <PublicPostPage draft={draft} post={post} />
  }

  return <StaticGoldPriceArticle />
}

async function StaticGoldPriceArticle() {
  const userProfile = await getUserFormProfile()

  return (
    <article className="bg-[#fffaf5] text-neutral-800">
      <header className="container pt-12 md:pt-16">
        <nav className="flex items-center gap-2 text-sm text-neutral-500" aria-label="Breadcrumb">
          <Link className="transition hover:text-[#b71920]" href="/">
            Home
          </Link>
          <span>/</span>
          <Link className="transition hover:text-[#b71920]" href="/blogs">
            Blogs
          </Link>
          <span>/</span>
          <span className="text-neutral-800">Gold Rate</span>
        </nav>
      </header>

      <div className="container pb-14 pt-8 md:pb-16 md:pt-10">
        <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start">
          <main className="overflow-hidden">
            <div className="bg-white px-4 py-6 md:px-7 md:py-8">
              <div className="pb-8">
                <h1 className="text-2xl font-bold leading-[1.15] tracking-tight text-neutral-950 md:text-3xl">
                  {article.title}
                </h1>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm font-normal text-neutral-400">
                  <span>By {article.author}</span>
                  <span>{article.publishedAt}</span>
                  <span>{article.readingTime}</span>
                  <span>{article.category}</span>
                </div>
              </div>

              <div className="relative aspect-[3/2] min-h-[250px] overflow-hidden rounded-lg bg-[#f4ede5]">
                <Image
                  alt={article.image.alt}
                  className="object-contain"
                  fill
                  priority
                  sizes="(max-width: 1280px) 100vw, 850px"
                  src={article.image.url}
                />
              </div>
              <div className="mt-8 bg-[#fff6ea] px-5 py-5">
                <p className="text-sm leading-6 text-neutral-600">
                  <strong className="text-neutral-900">Important:</strong> These figures reproduce
                  the reference-rate snapshot used by the source article. Gold rates move during the
                  day; the final value depends on the live rate, tested purity and net gold weight
                  at the branch.
                </p>
              </div>

              <div className="space-y-12 pt-9 md:pt-12">
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b71920]">
                    At a glance
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-neutral-950">
                    What could 81 grams be worth?
                  </h2>
                  <p className="mt-4 max-w-3xl leading-8 text-neutral-600">
                    Using a 24K reference rate of {article.referenceRate}, 81 grams of 22K gold has
                    an indicative metal value of{' '}
                    <strong className="text-neutral-900">₹11,31,165</strong>. Coins and bars may be
                    closer to 24K, while most Indian jewellery is commonly 22K or 18K.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-bold text-neutral-950">81 gram value by purity</h2>
                  <div className="mt-5 overflow-x-auto rounded-lg">
                    <table className="w-full min-w-[620px] text-left text-sm">
                      <thead className="bg-[#a91016] text-white">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Purity</th>
                          <th className="px-4 py-2.5 font-semibold">Hallmark</th>
                          <th className="px-4 py-2.5 font-semibold">Reference rate</th>
                          <th className="px-4 py-2.5 font-semibold">Indicative 81g value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0dfcc]">
                        {article.rates.map((row) => (
                          <tr className="transition-colors hover:bg-[#fff9f1]" key={row.purity}>
                            <td className="px-4 py-2.5 font-bold text-[#b71920]">{row.purity}</td>
                            <td className="px-4 py-2.5 text-neutral-600">{row.hallmark}</td>
                            <td className="px-4 py-2.5 text-neutral-600">{row.rate}/g</td>
                            <td className="px-4 py-2.5 font-bold text-neutral-950">{row.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="bg-[#fff3df] p-6 md:p-8">
                  <div className="flex h-11 w-11 items-center justify-center bg-[#b71920] text-white">
                    <BadgeIndianRupee className="h-6 w-6" />
                  </div>
                  <h2 className="mt-5 text-2xl font-bold text-neutral-950">The resale formula</h2>
                  <p className="mt-3 leading-8 text-neutral-700">
                    <strong>Weight × purity fraction × current 24K rate</strong>
                  </p>
                  <div className="mt-4 bg-white px-5 py-4 font-mono text-sm text-neutral-800">
                    81 × 0.916 × ₹15,250 = ₹11,31,165 for 22K gold
                  </div>
                  <p className="mt-4 text-sm leading-6 text-neutral-600">
                    Stones, lac and other non-gold material should be separated from the net gold
                    weight and any deduction should be clearly explained before you accept an offer.
                  </p>
                </section>

                <section>
                  <h2 className="text-2xl font-bold text-neutral-950">
                    Before you sell 81 grams of gold
                  </h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {[
                      'Check the current rate before visiting',
                      'Carry valid Aadhaar and PAN documents',
                      'Watch the purity test and weighing process',
                      'Ask for every deduction in writing',
                      'Confirm the payment method in advance',
                      'Collect a signed transaction receipt',
                    ].map((item) => (
                      <div className="flex gap-3 bg-[#fff8f0] p-4" key={item}>
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#b71920]" />
                        <span className="text-sm leading-6 text-neutral-700">{item}</span>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b71920]">
                    Common questions
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-neutral-950">
                    Frequently asked questions
                  </h2>
                  <div className="mt-4 border-t border-neutral-200">
                    {article.faqs.map((faq) => (
                      <div
                        className="border-b border-neutral-200 bg-[#f8fafb] px-4 py-3.5 md:px-7"
                        key={faq.question}
                      >
                        <h3 className="text-base font-semibold text-neutral-800">{faq.question}</h3>
                        <p className="mt-1.5 text-sm leading-6 text-neutral-600">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </main>

          <aside className="xl:sticky xl:top-6">
            <Suspense fallback={<div className="h-[640px] bg-[#fff2e5]" />}>
              <BlogValuationForm userProfile={userProfile} />
            </Suspense>
          </aside>
        </div>
      </div>
    </article>
  )
}
