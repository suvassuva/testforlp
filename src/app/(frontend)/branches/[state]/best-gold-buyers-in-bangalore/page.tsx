import type { Metadata } from 'next'

import {
  BadgeCheck,
  Banknote,
  CreditCard,
  FileCheck,
  Landmark,
  Scale,
  ShieldCheck,
  Store,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Pool } from 'pg'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { FAQSectionsForPath } from '@/blocks/FAQ/Component'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'

import { ActiveBranchesMap, type BranchMapLocation } from '../../../contact-us/ActiveBranchesMap'
import { getBranchDetailHref } from '../../branchDetail'

const SEO_PATH = '/branches/karnataka/best-gold-buyers-in-bangalore'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const serviceCards = [
  {
    title: 'Gold Jewellery Selling',
    text: 'Chains, bangles, rings, earrings, and necklaces are checked with visible purity testing, calibrated weighing, and current market-rate calculation.',
  },
  {
    title: 'Gold Coin & Gold Bar Selling',
    text: 'Coins and bullion receive structured valuation through advanced testing equipment, accurate weight checks, and market-aligned pricing.',
  },
  {
    title: 'Doorstep Gold Evaluation Services',
    text: 'Certified evaluators can support safe purity analysis, clear valuation, and secure instant payment without extended branch travel.',
  },
  {
    title: 'Gold Loan Settlement Assistance',
    text: 'Specialists help individuals release pledged jewellery and complete resale using transparent pricing and reliable settlement options.',
  },
]

const documents = [
  {
    icon: BadgeCheck,
    title: 'Aadhaar Card',
    text: 'Carry your Aadhaar card for a smooth KYC check.',
  },
  {
    icon: FileCheck,
    title: 'Address Proof',
    text: 'Address proof may be required when a purchase invoice is unavailable.',
  },
  {
    icon: CreditCard,
    title: 'Photo ID Proof',
    text: 'A valid photo ID helps complete verification for secure transactions.',
  },
]

const benefits = [
  {
    icon: Banknote,
    title: 'Instant Cash or Transfer',
    text: 'Receive payment through cash, UPI, or bank transfer after accepting the final valuation.',
  },
  {
    icon: Scale,
    title: 'German XRF Testing',
    text: 'Non-destructive purity testing helps sellers understand the exact gold content.',
  },
  {
    icon: Landmark,
    title: 'Pledged Gold Support',
    text: 'Guidance is available for releasing pledged jewellery before resale.',
  },
  {
    icon: Store,
    title: 'Multiple Branches Available',
    text: 'Bangalore customers can choose nearby Attica branches for convenient service.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent & Fair Valuation',
    text: 'Purity, weight, rate, and deductions are explained before payment.',
  },
  {
    icon: BadgeCheck,
    title: 'Professional and Certified Staff',
    text: 'Trained evaluators handle jewellery with clear communication and secure procedures.',
  },
]

const accordions = [
  [
    'Why do people sell gold?',
    'People sell unused jewellery, damaged ornaments, coins, or pledged gold to arrange urgent funds, consolidate assets, or convert idle gold into immediate liquidity.',
  ],
  [
    'Why sell your gold in Bangalore, Karnataka?',
    'Bangalore has strong access to professional gold buyers, transparent evaluation facilities, branch networks, and fast payment options for local sellers.',
  ],
  [
    'Process to sell gold in Bangalore, Karnataka',
    'Visit a branch, complete KYC, test purity through XRF analysis, verify weight, review the final offer, and receive payment after acceptance.',
  ],
  [
    'How to get the best value from gold buyers in Bangalore, Karnataka',
    'Check the live gold rate, carry available bills, compare transparent valuations, and choose buyers who test purity in front of you.',
  ],
  [
    'How to choose the best gold buyers in Bangalore, Karnataka',
    'Prefer established buyers with clear KYC procedures, calibrated weighing, non-destructive testing, and immediate documented payment.',
  ],
  [
    'Gold cost in Bangalore, Karnataka',
    'Gold resale value changes with live market rates, ornament purity, net weight, and applicable handling or refining deductions.',
  ],
] as const

const faqs = [
  [
    'Who are considered the best gold buyers in Bangalore, Karnataka?',
    'Trusted gold buyers are usually those who provide transparent XRF testing, clear rate calculation, secure KYC, and immediate payment.',
  ],
  [
    'What documents are required to sell gold in Bangalore?',
    'Carry Aadhaar, PAN, or another valid photo ID. Address proof or purchase bills may be requested depending on the transaction.',
  ],
  [
    'Do gold buyers in Bangalore accept broken jewellery?',
    'Yes. Broken or old jewellery can be valued based on purity and net gold weight rather than ornament condition.',
  ],
  [
    'How do gold buyers in Bangalore test gold purity?',
    'Professional buyers use German XRF testing to check purity without melting jewellery during the initial evaluation.',
  ],
  [
    'How quickly do gold buyers in Bangalore pay after evaluation?',
    'Payment is generally completed immediately after the seller accepts the final valuation and KYC is complete.',
  ],
] as const

export const dynamic = 'force-dynamic'

export default async function BangaloreGoldBuyersPage({
  params,
}: {
  params: Promise<{ state: string }>
}) {
  const { state } = await params

  if (state.toLowerCase() !== 'karnataka') {
    notFound()
  }

  const bangaloreBranches = await getBangaloreBranchLocations()

  return (
    <>
      <StaticSeoScripts path={SEO_PATH} />
      <main className="bg-white text-[#27211f]">
        <section className="overflow-hidden bg-[#b70404] text-white">
          <div className="container grid items-center gap-10 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:py-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd15a]">
                Home / Branches / Karnataka / Best Gold Buyers in Bangalore
              </p>
              <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-6xl">
                Best Gold Buyers in Bangalore, Karnataka
              </h1>
              <p className="mt-5 max-w-2xl text-sm leading-7 text-red-50 md:text-base">
                Selling gold in Bangalore becomes more secure when individuals approach buyers who
                prioritise transparent valuation, scientific purity testing, and immediate
                settlement without hidden deductions.
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-red-50 md:text-base">
                Attica Gold Company supports sellers with organised procedures, clear explanations,
                German XRF testing, and dependable payment options across Bangalore.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link className={primaryButtonClassName} href="/nearby">
                  Check Live Gold Rate
                </Link>
                <Link
                  className={secondaryButtonClassName}
                  href="/branches?state=Karnataka&city=Bangalore"
                >
                  Find Nearest Branch
                </Link>
              </div>
            </div>
            <div className="relative min-h-[280px] overflow-hidden bg-[#f6b323] md:min-h-[420px]">
              <Image
                alt="Attica Gold Company branch for gold buyers in Bangalore"
                className="object-cover"
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                src="/images/attica-gold-company-store-the-best-gold-buyer-kannada.webp"
              />
            </div>
          </div>
        </section>

        {bangaloreBranches.length > 0 ? (
          <section className="bg-white py-12 md:py-16">
            <div className="container grid items-stretch gap-8 lg:grid-cols-[0.35fr_0.65fr]">
              <div className="relative min-h-[320px] overflow-hidden rounded-lg bg-[#f6b323] md:min-h-[430px]">
                <Image
                  alt="Attica Gold Company Bangalore branch exterior"
                  className="object-cover"
                  fill
                  sizes="(min-width: 1024px) 32vw, 100vw"
                  src="/images/attica-gold-company-store-the-best-gold-buyer-kannada.webp"
                />
              </div>
              <ActiveBranchesMap
                branches={bangaloreBranches}
                title="Attica Gold Company Branches in Bangalore"
              />
            </div>
          </section>
        ) : null}

        <section className="py-14 md:py-20">
          <div className="container">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="text-3xl font-extrabold text-neutral-950">
                Services Offered By Best Gold Buyers In Bangalore, Karnataka
              </h2>
              <p className="mt-3 text-sm leading-6 text-neutral-600">
                Professional gold buyers across Bangalore provide streamlined services for sellers
                who need transparent purity checks, fair pricing, and quick financial settlement.
              </p>
            </div>
            <div className="mx-auto mt-9 grid max-w-4xl gap-4 md:grid-cols-2">
              {serviceCards.map(({ text, title }) => (
                <article className="border-b-4 border-[#ffc400] bg-white p-6 shadow-sm" key={title}>
                  <h3 className="flex items-center gap-3 text-base font-bold text-neutral-950">
                    <BadgeCheck className="h-5 w-5 text-[#ffc400]" />
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <FAQSectionsForPath
          path={SEO_PATH}
          variables={{ city: 'Bangalore', state: 'Karnataka' }}
          fallback={
            <section className="bg-[#fafafa] py-14 md:py-20">
              <div className="container">
                <div className="mx-auto max-w-3xl text-center">
                  <h2 className="text-3xl font-extrabold text-neutral-950">
                    Documents Required For Selling Gold In Bangalore, Karnataka
                  </h2>
                  <p className="mt-3 text-sm text-neutral-600">
                    Keep basic identity documents ready for a smoother and safer transaction.
                  </p>
                </div>
                <div className="mx-auto mt-8 grid max-w-3xl gap-5 md:grid-cols-3">
                  {documents.map(({ icon: Icon, text, title }) => (
                    <article
                      className="border border-[#ffc400] bg-white p-6 text-center"
                      key={title}
                    >
                      <Icon className="mx-auto h-9 w-9 text-[#a80e15]" />
                      <h3 className="mt-5 text-sm font-bold text-neutral-950">{title}</h3>
                      <p className="mt-2 text-xs leading-5 text-neutral-600">{text}</p>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          }
        />

        <section className="py-12">
          <div className="container mx-auto max-w-5xl">
            <div className="space-y-3">
              {accordions.map(([question, answer]) => (
                <details className="group bg-[#ffe2db] px-5 py-4" key={question}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-extrabold text-neutral-950">
                    {question}
                    <span className="text-xl transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-neutral-700">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="py-14 md:py-20">
          <div className="container">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="text-3xl font-extrabold text-neutral-950">
                Why Attica Gold Company Is The Best Gold Buyer In Bangalore, Karnataka
              </h2>
              <p className="mt-3 text-sm leading-6 text-neutral-600">
                Bangalore customers choose Attica for transparent testing, professional staff, and
                reliable payment support.
              </p>
            </div>
            <div className="mx-auto mt-9 grid max-w-5xl gap-4 md:grid-cols-3">
              {benefits.map(({ icon: Icon, text, title }) => (
                <article className="border border-[#ffc400] bg-white p-6 text-center" key={title}>
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ffc400] text-[#8f0d13]">
                    <Icon className="h-7 w-7" />
                  </span>
                  <h3 className="mt-5 text-sm font-extrabold text-neutral-950">{title}</h3>
                  <p className="mt-2 text-xs leading-5 text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#fafafa] py-14 md:py-20">
          <div className="container">
            <h2 className="text-center text-3xl font-extrabold text-neutral-950">
              FAQs About Best Gold Buyers In Bangalore, Karnataka
            </h2>
            <div className="mx-auto mt-8 max-w-5xl space-y-3">
              {faqs.map(([question, answer]) => (
                <details
                  className="group border border-neutral-200 bg-white px-5 py-4"
                  key={question}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-neutral-950">
                    {question}
                    <span className="text-lg transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-6 text-neutral-600">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>
}): Promise<Metadata> {
  const { state } = await params

  if (state.toLowerCase() !== 'karnataka') {
    return {}
  }

  return buildStaticSeoMetadata(SEO_PATH, {
    title: 'Best Gold Buyers in Bangalore, Karnataka | Attica Gold Company',
    description:
      'Sell gold in Bangalore, Karnataka with Attica Gold Company for transparent valuation, German XRF purity testing, pledged gold support, and instant payment.',
    alternates: {
      canonical: SEO_PATH,
    },
  })
}

const primaryButtonClassName =
  'inline-flex h-11 items-center justify-center rounded-md bg-[#ffc400] px-6 text-sm font-bold text-[#8f0d13]'

const secondaryButtonClassName =
  'inline-flex h-11 items-center justify-center rounded-md bg-white px-6 text-sm font-bold text-[#8f0d13]'

type BangaloreBranchLocationRow = {
  address: string
  area: string
  branch_id: string
  branch_name: string
  city: string
  latitude: string
  longitude: string
  map_url: string
  name: string
  state: string
}

async function getBangaloreBranchLocations(): Promise<BranchMapLocation[]> {
  try {
    const tableResult = await pool.query<{ branches_table: string | null }>(
      `SELECT to_regclass('public.branches')::text AS branches_table`,
    )

    if (!tableResult.rows[0]?.branches_table) {
      return []
    }

    const result = await pool.query<BangaloreBranchLocationRow>(
      `SELECT
         COALESCE(branch_id, '') AS branch_id,
         COALESCE(branch_name, '') AS branch_name,
         COALESCE(area, '') AS area,
         COALESCE(NULLIF(branch_name, ''), area, branch_id) AS name,
         CONCAT_WS(', ', NULLIF(addressline, ''), NULLIF(area, ''), NULLIF(city, ''), NULLIF(state, ''), NULLIF(pincode, '')) AS address,
         COALESCE(city, '') AS city,
         COALESCE(state, '') AS state,
         latitude,
         longitude,
         COALESCE(url, '') AS map_url
       FROM branches
       WHERE status = 1
         AND lower(trim(state)) = 'karnataka'
         AND lower(trim(city)) = ANY($1::text[])
         AND latitude IS NOT NULL
         AND trim(latitude) <> ''
         AND longitude IS NOT NULL
         AND trim(longitude) <> ''
       ORDER BY trim(area) ASC, branch_name ASC, branch_id ASC`,
      [['bangalore', 'bengaluru']],
    )

    return result.rows
      .map((branch) => ({
        address: branch.address,
        branchId: branch.branch_id,
        city: branch.city,
        href: getBranchDetailHref({
          area: branch.area,
          branch_name: branch.branch_name,
          state: branch.state,
        }),
        latitude: Number(branch.latitude),
        longitude: Number(branch.longitude),
        mapUrl: branch.map_url,
        name: branch.name,
        state: branch.state,
      }))
      .filter((branch) => Number.isFinite(branch.latitude) && Number.isFinite(branch.longitude))
  } catch {
    return []
  }
}
