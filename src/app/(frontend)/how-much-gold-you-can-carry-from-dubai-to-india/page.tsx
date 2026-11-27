import type { Metadata } from 'next'

import { BlogValuationForm } from '@/components/BlogValuationForm'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { serializeStructuredData } from '@/lib/articleStructuredData'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { getUserFormProfile } from '@/lib/userFormProfile'
import { getServerSideURL } from '@/utilities/getURL'
import { CalendarDays, Clock3, Plane, ShieldCheck } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'

const path = '/blogs/how-much-gold-you-can-carry-from-dubai-to-india'
const title = 'How Much Gold You Can Carry From Dubai to India in 2026'
const description =
  'Learn the 2026 Indian Customs rules for carrying gold from Dubai to India, including duty-free jewellery limits, declarations, documents, and penalties.'
const image = '/images/gold-from-dubai-to-india-customs.png'
const publishedTime = '2026-03-17T09:00:00+05:30'
const modifiedTime = '2026-09-04T12:00:00+05:30'
const officialCustomsURL = 'https://www.cbic.gov.in/entities/internationalTravellers'

const fallbackMetadata: Metadata = {
  alternates: { canonical: `${path}/` },
  authors: [{ name: 'Attica Gold Team' }],
  category: 'Attica Gold',
  description,
  keywords: [
    'how much gold can carry from Dubai to India',
    'gold limit from Dubai to India',
    'Dubai gold customs duty India',
    'duty free gold limit India',
    'Indian customs gold rules 2026',
  ],
  openGraph: {
    description,
    images: [
      {
        alt: 'Gold jewellery being carried by air from Dubai to India',
        height: 1024,
        url: image,
        width: 1536,
      },
    ],
    locale: 'en_IN',
    modifiedTime,
    publishedTime,
    siteName: 'Attica Gold Company',
    title,
    type: 'article',
    url: `${path}/`,
  },
  robots: { follow: true, index: true },
  title,
  twitter: {
    card: 'summary_large_image',
    description,
    images: [image],
    title,
  },
}

const allowanceRows = [
  ['Female passenger', '40 grams of jewellery', 'More than one year abroad'],
  ['Other than female passenger', '20 grams of jewellery', 'More than one year abroad'],
]

const goldTypeRows = [
  ['Gold jewellery', 'Special weight-based allowance may apply', 'Keep invoices and proof of stay'],
  [
    'Gold bars / biscuits',
    'Not covered by the jewellery allowance',
    'Declare and verify eligibility',
  ],
  ['Gold coins', 'Not covered by the jewellery allowance', 'Declare and verify eligibility'],
  [
    'Worn personal jewellery',
    'Assessed on the facts of the journey',
    'Carry ownership or purchase proof',
  ],
  ['Unaccompanied gold', 'Separate rules apply', 'Check cargo/import rules before sending'],
]

const documents = [
  'Valid passport and visa or residence documents',
  'Travel records showing how long you stayed abroad',
  'Original purchase invoice showing weight, purity, price, date, and seller',
  'Purity certificate or jewellery appraisal, when available',
  'Dubai VAT-refund paperwork, when applicable',
  'Indian Customs declaration and duty-payment receipt, when applicable',
]

const faqs = [
  {
    answer:
      'Under the 2026 CBIC traveller guidance, an eligible returning passenger who has stayed abroad for more than one year may bring jewellery duty-free up to 40 grams for a female passenger or 20 grams for a passenger other than female. The allowance is weight-based. Check the latest CBIC guidance before travel because rules and duty rates can change.',
    question: 'How much gold can a person carry from Dubai without paying customs duty?',
  },
  {
    answer:
      'Yes. Current CBIC guidance lists a 40-gram jewellery allowance for an eligible female passenger and 20 grams for an eligible passenger other than female, after a stay abroad of more than one year.',
    question: 'Is there a difference in gold limits for men and women?',
  },
  {
    answer:
      'Declare the excess through the Red Channel and pay any duty assessed by Customs. Non-declaration can lead to detention, confiscation, penalties, or prosecution depending on the facts.',
    question: 'What happens if I exceed the gold limit allowed by Indian Customs?',
  },
  {
    answer:
      'Gold may be carried as baggage, subject to airline security requirements and Indian Customs rules. Keep it secure, retain purchase documents, and declare it whenever required.',
    question: 'Can I carry gold from Dubai to India in my luggage?',
  },
  {
    answer:
      'Use a secure jewellery case in your hand baggage, follow airline security instructions, and keep the invoice and supporting documents accessible. Never conceal gold from Customs.',
    question: 'How should I carry gold jewellery on a flight?',
  },
]

const toc = [
  ['new-customs-rules', 'New Indian Customs Rules for Gold Import'],
  ['how-much-gold', 'How Much Gold Can You Carry From Dubai to India?'],
  ['duty-free-limit', 'How Much Gold Is Allowed Duty-Free?'],
  ['types-of-gold', 'Type of Gold: Duty-Free vs. Dutiable'],
  ['male-passengers', 'Gold Limit for Male Passengers'],
  ['female-passengers', 'Gold Limit for Female Passengers'],
  ['children', 'Gold Carried for or by Children'],
  ['customs-duty', 'Customs Duty on Gold From Dubai'],
  ['gold-bars', 'Customs Rules for Gold Bars'],
  ['gold-coins', 'Customs Rules for Gold Coins'],
  ['duty-calculation', 'How Customs Calculates Duty'],
  ['documents', 'Documents Required at the Airport'],
  ['how-to-get-duty-free', 'How to Get Gold Duty-Free'],
  ['how-to-declare', 'How to Declare Gold'],
  ['exceed-the-limit', 'What Happens If You Exceed the Limit?'],
  ['non-declaration', 'Consequences of Non-Declaration'],
  ['avoid-penalties', 'Tips to Avoid Customs Penalties'],
  ['final-thoughts', 'Final Thoughts'],
  ['faqs', 'Frequently Asked Questions'],
]

export function generateMetadata() {
  return buildStaticSeoMetadata(path, fallbackMetadata)
}

export default async function DubaiGoldCarryPage() {
  const userProfile = await getUserFormProfile()
  const siteURL = getServerSideURL()
  const canonicalURL = `${siteURL}${path}/`
  const imageURL = `${siteURL}${image}`
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@id': `${canonicalURL}#webpage`,
        '@type': ['WebPage', 'FAQPage'],
        dateModified: modifiedTime,
        datePublished: publishedTime,
        description,
        inLanguage: 'en-IN',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          name: faq.question,
        })),
        name: title,
        primaryImageOfPage: { '@id': `${canonicalURL}#primaryimage` },
        url: canonicalURL,
      },
      {
        '@id': `${canonicalURL}#primaryimage`,
        '@type': 'ImageObject',
        caption: 'Gold jewellery being carried by air from Dubai to India',
        contentUrl: imageURL,
        height: 1024,
        inLanguage: 'en-IN',
        url: imageURL,
        width: 1536,
      },
      {
        '@id': `${canonicalURL}#article`,
        '@type': 'BlogPosting',
        articleSection: 'Attica Gold',
        author: { '@type': 'Organization', name: 'Attica Gold Company', url: `${siteURL}/` },
        dateModified: modifiedTime,
        datePublished: publishedTime,
        description,
        headline: title,
        image: [imageURL],
        inLanguage: 'en-IN',
        keywords:
          'Dubai gold customs duty India, duty-free gold limit India, Indian Customs gold rules 2026',
        mainEntityOfPage: { '@id': `${canonicalURL}#webpage` },
        publisher: {
          '@id': `${siteURL}/#organization`,
          '@type': 'Organization',
          name: 'Attica Gold Company',
        },
        url: canonicalURL,
      },
      {
        '@id': `${canonicalURL}#breadcrumb`,
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', item: `${siteURL}/`, name: 'Home', position: 1 },
          { '@type': 'ListItem', item: `${siteURL}/blogs/`, name: 'Blogs', position: 2 },
          { '@type': 'ListItem', item: canonicalURL, name: title, position: 3 },
        ],
      },
    ],
  }

  return (
    <article className="bg-[#fffaf5] text-neutral-800">
      <StaticSeoScripts path={path} />
      <script
        dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }}
        type="application/ld+json"
      />

      <header className="container !max-w-[1500px] pt-6 md:pt-8">
        <nav
          className="flex flex-wrap items-center gap-2 text-sm text-neutral-500"
          aria-label="Breadcrumb"
        >
          <Link className="transition hover:text-[#b71920]" href="/">
            Home
          </Link>
          <span>/</span>
          <Link className="transition hover:text-[#b71920]" href="/blogs">
            Blogs
          </Link>
          <span>/</span>
          <span className="text-neutral-800">Gold from Dubai to India</span>
        </nav>
      </header>

      <div className="container !max-w-[1500px] pb-16 pt-4 md:pt-5">
        <div className="grid gap-10 xl:grid-cols-[260px_minmax(0,1fr)_360px] xl:items-start xl:gap-0">
          <aside className="hidden max-h-[calc(100vh-7rem)] overflow-y-auto xl:sticky xl:top-24 xl:block xl:pr-6">
            <TableOfContents />
          </aside>

          <main className="min-w-0 overflow-hidden bg-white px-4 py-7 md:px-8 md:py-10">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b71920]">
              Attica Gold
            </p>
            <h1 className="mt-3 max-w-4xl text-3xl font-bold leading-tight tracking-tight text-neutral-950 md:text-5xl">
              {title}
            </h1>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-500">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4" />
                March 17, 2026
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock3 className="h-4 w-4" />
                11 min read
              </span>
              <span>Updated September 4, 2026</span>
            </div>

            <div className="relative mt-8 aspect-[3/2] overflow-hidden rounded-xl bg-[#5f0b10]">
              <Image
                alt="Gold jewellery being carried by air from Dubai to India"
                className="object-cover"
                fill
                priority
                sizes="(max-width: 1280px) 100vw, 850px"
                src={image}
              />
            </div>

            <div className="prose prose-neutral mt-9 max-w-none prose-headings:scroll-mt-24 prose-headings:text-neutral-950 prose-h2:mt-12 prose-h2:text-3xl prose-h3:mt-8 prose-a:text-[#a91016] prose-a:no-underline hover:prose-a:underline prose-li:leading-7 prose-p:leading-8">
              <p>
                Many Indians travel from Dubai to India every month, and gold is one of the most
                common purchases they bring home. Dubai is known for competitive gold rates,
                dependable purity, and a wide variety of jewellery designs.
              </p>
              <p>
                <strong>Also Read:</strong>{' '}
                <Link href="/online-gold-rate">Live Gold Price Today</Link>
              </p>
              <p>
                Before flying home, however, it is important to understand how much gold you can
                carry, when it must be declared, and which documents Indian Customs may request.
                This guide explains the main rules in plain language.
              </p>

              <div className="not-prose rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
                <strong>Important 2026 update:</strong> CBIC guidance issued under the 2026 baggage
                framework describes the special jewellery allowance by weight and removes the old
                value caps. Customs rules, tariff values, and duty rates can change. Always confirm
                your eligibility and the latest rate on the{' '}
                <a
                  className="font-bold underline"
                  href={officialCustomsURL}
                  rel="noreferrer"
                  target="_blank"
                >
                  official CBIC international-traveller portal
                </a>{' '}
                before travelling.
              </div>

              <div className="not-prose xl:hidden">
                <TableOfContents />
              </div>

              <h2 id="new-customs-rules">New Indian Customs Rules for Gold Import</h2>
              <p>
                Indian Customs rules apply to tourists, NRIs, workers returning from Dubai, and
                Indian residents. The treatment depends on the form of gold, the passenger’s
                eligibility, the length of stay abroad, and whether the gold is honestly declared.
              </p>
              <BulletList
                items={[
                  'The special allowance is for jewellery in bona fide baggage, not investment gold such as bars or coins.',
                  'An eligible returning resident or tourist of Indian origin must have stayed abroad for more than one year.',
                  'Female passengers and passengers other than female have different weight allowances.',
                  'Gold outside an applicable allowance should be declared through the Red Channel.',
                  'Non-declaration may result in confiscation, penalties, or prosecution.',
                ]}
              />

              <h2 id="how-much-gold">How Much Gold Can You Carry From Dubai to India?</h2>
              <p>
                The duty-free jewellery allowance is not the same as the total amount Customs may
                permit you to import. Eligible passengers may receive the weight-based allowance
                below. Gold beyond that allowance, and gold in another form, may be dutiable and
                must be assessed under the rules applicable on the day of arrival.
              </p>

              <h2 id="duty-free-limit">How Much Gold Is Allowed From Dubai to India Duty-Free?</h2>
              <p>
                Current official guidance provides the following special jewellery allowance for an
                eligible returning resident or tourist of Indian origin after more than one year
                abroad:
              </p>
              <ArticleTable
                headers={['Passenger', 'Maximum duty-free jewellery', 'Eligibility']}
                rows={allowanceRows}
              />
              <p>
                The allowance applies to jewellery and is now described on a weight-only basis.
                Older references to value caps of ₹50,000 and ₹1,00,000 are outdated under the 2026
                guidance.
              </p>

              <h2 id="types-of-gold">Type of Gold Permitted: Duty-Free vs. Dutiable</h2>
              <p>
                Jewellery, bars, biscuits, coins, and unaccompanied gold are not treated alike. Use
                this table as a planning guide, then confirm the latest position with CBIC before
                purchase or travel.
              </p>
              <ArticleTable
                headers={['Type of gold', 'General treatment', 'What to do']}
                rows={goldTypeRows}
              />

              <h2 id="male-passengers">Duty-Free Gold Limit for Male Passengers</h2>
              <p>
                The official 2026 traveller guide uses the term “other than female passenger” and
                permits up to <strong>20 grams of jewellery</strong> duty-free for an eligible
                passenger who has stayed abroad for more than one year. Any amount outside the
                allowance should be declared for Customs assessment.
              </p>

              <h2 id="female-passengers">Duty-Free Gold Limit for Female Passengers</h2>
              <p>
                An eligible female passenger who has stayed abroad for more than one year may bring
                up to <strong>40 grams of jewellery</strong> duty-free. Keep invoices and travel
                records available so Customs can verify the jewellery and eligibility.
              </p>

              <h2 id="children">Gold Carried for or by Children</h2>
              <p>
                Do not assume that a child automatically creates an additional allowance. A minor’s
                eligibility and the character of the jewellery can depend on the facts and the
                current baggage rules. Check directly with Customs before relying on a separate
                allowance, and carry proof of the parent-child relationship and purchase documents.
              </p>

              <h2 id="customs-duty">Customs Duty on Gold in India From Dubai</h2>
              <p>
                Duty depends on the passenger’s eligibility, duration of stay, type and purity of
                gold, assessable value, and current notifications. The standard baggage-duty rate
                and special rate available to an eligible passenger importing permitted gold are
                different concepts. Because rates and tariff values are revised, calculate the
                amount from current CBIC notifications rather than relying on an old percentage.
              </p>

              <h2 id="gold-bars">Customs Rules for Gold Bars</h2>
              <p>
                Gold bars and biscuits are investment gold and do not qualify for the jewellery
                allowance. They should be declared regardless of size. Eligibility to import them as
                passenger baggage, the maximum quantity, and the applicable duty must be confirmed
                under the current Customs notification.
              </p>
              <BulletList
                items={[
                  'Carry the original invoice with the seller name, date, weight, purity, and price.',
                  'Keep any refinery serial number, sealed packaging, and purity certificate intact.',
                  'Budget for assessed duty before comparing the final Dubai and India purchase cost.',
                  'Use the Red Channel and obtain an official receipt for any duty paid.',
                ]}
              />

              <h2 id="gold-coins">Customs Rules for Gold Coins</h2>
              <p>
                Gold coins are also investment gold, so the special jewellery allowance does not
                cover them. Keep the original invoice, any purity certificate, and sealed packaging
                showing the weight. Different forms and purity levels can be valued differently, and
                Customs will apply the rules in force on the date of arrival.
              </p>

              <h2 id="duty-calculation">Custom Duty on Gold Calculation in India</h2>
              <p>Customs may consider all of the following when assessing gold:</p>
              <BulletList
                items={[
                  'Weight and purity of the gold item',
                  'Form of gold: jewellery, coin, bar, biscuit, or another form',
                  'Notified tariff value or other applicable valuation basis',
                  'Duration of the passenger’s stay abroad and eligibility',
                  'Purchase invoices and supporting certificates',
                  'Any quantity outside the duty-free allowance',
                ]}
              />

              <h2 id="documents">Documents Required at the Airport</h2>
              <p>
                Keeping the correct paperwork accessible can reduce delays and make valuation
                easier. Carry the originals where practical.
              </p>
              <BulletList items={documents} />

              <h2 id="how-to-get-duty-free">How to Get Gold Duty-Free From Dubai to India</h2>
              <p>
                Duty-free treatment depends on meeting the legal conditions; it is not created by
                how the gold is packed or worn. To use the special jewellery allowance, make sure
                you are an eligible returning resident or tourist of Indian origin, have stayed
                abroad for more than one year, and carry jewellery within the applicable weight.
              </p>
              <BulletList
                items={[
                  'Purchase jewellery rather than assuming that bars, biscuits, or coins qualify.',
                  'Keep the original invoice and any available purity certificate.',
                  'Carry travel records that establish the duration of your stay abroad.',
                  'Keep the jewellery secure and accessible for inspection.',
                  'Use the Red Channel if the gold is outside the allowance or you are unsure.',
                ]}
              />

              <h2 id="how-to-declare">How to Declare Gold at an Airport in India</h2>
              <ol>
                <li>
                  <strong>Choose the Red Channel</strong> when carrying dutiable gold or when you
                  are unsure whether an allowance applies.
                </li>
                <li>
                  <strong>Submit the required declaration</strong> with the type, total weight,
                  value, and purchase details.
                </li>
                <li>
                  <strong>Present the gold and documents</strong> for inspection and valuation.
                </li>
                <li>
                  <strong>Pay the assessed duty</strong> using an accepted method and retain the
                  official receipt.
                </li>
                <li>
                  <strong>Leave only after clearance</strong> from the Customs officer.
                </li>
              </ol>

              <h2 id="exceed-the-limit">What Happens If You Exceed the Limit?</h2>
              <p>
                Exceeding a duty-free allowance does not by itself mean the gold must be hidden or
                abandoned. Declare it so Customs can determine whether it is permitted and assess
                any duty. Concealment or a false declaration may result in seizure, confiscation,
                financial penalties, questioning, and possible prosecution under the Customs Act.
              </p>

              <h2 id="non-declaration">Consequences of Non-Declaration of Excess Gold</h2>
              <p>
                Indian Customs officers may inspect baggage and personal effects and ask for the
                source, value, and intended use of gold. Undeclared or concealed gold can be
                detained or seized, and the passenger may face confiscation proceedings, a monetary
                penalty, delayed clearance, or criminal action depending on the circumstances. When
                in doubt, make a declaration and let Customs determine the correct treatment.
              </p>

              <h2 id="avoid-penalties">Tips to Avoid Customs Penalties</h2>
              <BulletList
                items={[
                  'Check the official CBIC traveller guidance shortly before departure.',
                  'Declare gold whenever you are unsure whether it falls within an allowance.',
                  'Carry original invoices and proof of purity, weight, and stay abroad.',
                  'Do not conceal gold in clothing, baggage linings, or other objects.',
                  'Keep jewellery secure and accessible for inspection.',
                  'Retain the Customs receipt after paying duty.',
                ]}
              />

              <h2 id="final-thoughts">Final Thoughts</h2>
              <p>
                Bringing gold from Dubai to India can be straightforward when you check the current
                rule, keep purchase documents, and declare any dutiable gold. The key 2026 jewellery
                allowances are 40 grams for an eligible female passenger and 20 grams for an
                eligible passenger other than female after more than one year abroad. Other gold and
                excess quantities require Customs review.
              </p>

              <section className="not-prose my-12 rounded-2xl bg-[#740b10] p-6 text-white md:p-9">
                <ShieldCheck className="h-9 w-9 text-[#ffd17b]" />
                <h2 className="mt-4 text-3xl font-bold">
                  Looking to Sell Gold in India? Choose Attica Gold Company
                </h2>
                <p className="mt-4 leading-7 text-white/85">
                  Get a transparent purity check, a valuation linked to the live gold rate, clear
                  paperwork, and prompt payment at an Attica Gold Company branch.
                </p>
                <Link
                  className="mt-7 inline-flex rounded-full bg-[#ffd17b] px-6 py-3 text-sm font-bold text-[#69090e] transition hover:bg-white"
                  href="/contact-us"
                >
                  Contact Attica Gold Company
                </Link>
              </section>

              <section id="faqs">
                <h2>Frequently Asked Questions</h2>
                <div className="not-prose mt-5 divide-y divide-[#ead8c4] border-y border-[#ead8c4]">
                  {faqs.map((faq) => (
                    <div className="py-5" key={faq.question}>
                      <h3 className="text-lg font-bold text-neutral-950">{faq.question}</h3>
                      <p className="mt-2 text-sm leading-7 text-neutral-600">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </section>

              <p className="rounded-lg bg-neutral-100 p-4 text-sm text-neutral-600">
                <strong>Disclaimer:</strong> This guide is general information, not legal advice.
                Customs rules, eligibility, notified tariff values, and duty rates may change.
                Confirm the latest requirements with CBIC or the arrival airport before travelling.
              </p>
            </div>
          </main>

          <aside className="xl:sticky xl:top-24 xl:pl-6">
            <Suspense fallback={<div className="h-[640px] bg-[#fff2e5]" />}>
              <BlogValuationForm userProfile={userProfile} />
            </Suspense>
          </aside>
        </div>
      </div>
    </article>
  )
}

function TableOfContents() {
  return (
    <nav
      className="my-10 rounded-xl border border-[#ead8c4] bg-[#fff5e8] p-5 shadow-sm xl:my-0"
      aria-label="Table of contents"
    >
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b71920]">On this page</p>
      <h2 className="mt-2 text-xl font-bold text-neutral-950">Table of Contents</h2>
      <ol className="mt-4 space-y-2.5 text-sm">
        {toc.map(([id, label], index) => (
          <li key={id}>
            <a
              className="group flex gap-2 leading-5 text-neutral-700 transition hover:text-[#b71920]"
              href={`#${id}`}
            >
              <span className="font-bold text-[#b71920]">{index + 1}.</span>
              <span>{label}</span>
            </a>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex items-center gap-2 border-t border-[#ead8c4] pt-4 text-xs text-neutral-500">
        <Plane className="h-4 w-4" /> Dubai to India traveller guide
      </div>
    </nav>
  )
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}

function ArticleTable({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="not-prose my-6 overflow-x-auto rounded-lg border border-[#ead8c4]">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead className="bg-[#a91016] text-white">
          <tr>
            {headers.map((header) => (
              <th className="px-4 py-3 font-semibold" key={header}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#f0dfcc]">
          {rows.map((row) => (
            <tr className="odd:bg-white even:bg-[#fff9f1]" key={row.join('|')}>
              {row.map((cell, index) => (
                <td
                  className={`px-4 py-3 ${index === 0 ? 'font-bold text-neutral-950' : 'text-neutral-700'}`}
                  key={`${cell}-${index}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
