import type { Metadata } from 'next'

import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CreditCard,
  FileCheck,
  Landmark,
  MapPin,
  Scale,
  ShieldCheck,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { Pool } from 'pg'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { FAQSectionsForPath } from '@/blocks/FAQ/Component'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { ActiveBranchesMap, type BranchMapLocation } from '../../contact-us/ActiveBranchesMap'
import { getBranchDetailHref } from '../branchDetail'
import { getBranchCityPath, toBranchSlug } from '@/lib/branchSlug'
import { BranchDirectory, queryBranchCityBySlug } from '../BranchDirectory'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const statePages = [
  {
    label: 'Karnataka',
    slug: 'karnataka',
    aliases: [] as string[],
    filterStates: ['karnataka'],
    imageSrc: '/images/attica-gold-company-store-the-best-gold-buyer-kannada.webp',
  },
  {
    label: 'Tamilnadu',
    slug: 'tamilnadu',
    aliases: [] as string[],
    filterStates: ['tamilnadu', 'tamil nadu', 'chennai'],
    imageSrc: '/images/attica-gold-company-store-the-best-gold-buyer-tamil.png',
  },
  {
    label: 'Telangana',
    slug: 'telangana',
    aliases: [] as string[],
    filterStates: ['telangana'],
    imageSrc: '/images/attica-gold-company-store-the-best-gold-buyer-telugu.png',
  },
  {
    label: 'Andhra Pradesh',
    slug: 'andhra-pradesh',
    // Amaravati is the state capital and is commonly used to refer to the
    // state itself, but it is not a branch city in the database.
    aliases: ['amaravati', 'amaravathi'] as string[],
    filterStates: ['andhra pradesh'],
    imageSrc: '/images/attica-gold-company-store-the-best-gold-buyer-telugu.png',
  },
  {
    label: 'Pondicherry',
    slug: 'pondicherry',
    // Puducherry is the official name of the union territory; the site's
    // canonical slug predates the 2006 rename.
    aliases: ['puducherry'] as string[],
    filterStates: ['pondicherry', 'puducherry'],
    imageSrc: '/images/attica-gold-company-store-the-best-gold-buyer-tamil.png',
  },
] as const

type StatePageConfig = (typeof statePages)[number]

const services = [
  {
    title: 'Gold Jewellery Selling',
    text: 'Chains, bangles, rings, earrings, and necklaces undergo visible purity testing, calibrated digital weighing, and live market rate calculation.',
  },
  {
    title: 'Gold Coin & Gold Bar Selling',
    text: 'Coins and bullion receive market-aligned pricing supported by advanced scanning equipment and accurate weighing.',
  },
  {
    title: 'Doorstep Gold Evaluation Services',
    text: 'Certified evaluators visit residences with portable testing kits, conduct safe purity analysis, and explain the valuation clearly.',
  },
  {
    title: 'Gold Loan Settlement Assistance',
    text: 'Specialists guide individuals in releasing pledged jewellery from banks or financial institutions and support resale using updated pricing.',
  },
]

const documents = [
  {
    icon: BadgeCheck,
    title: 'Aadhaar Card',
    text: 'Carry your Aadhaar card for an easy KYC check.',
  },
  {
    icon: FileCheck,
    title: 'Address Proof',
    text: 'If the purchase invoice is not available, local address proof is required.',
  },
  {
    icon: CreditCard,
    title: 'Photo ID Proof',
    text: 'If the purchase invoice is not available, photo ID proof is required.',
  },
]

const reasons = [
  {
    icon: Banknote,
    title: 'Instant Cash or Transfer',
    text: 'Immediate payment through cash, UPI, or secure bank transfer without unnecessary waiting.',
  },
  {
    icon: Scale,
    title: 'German XRF Testing',
    text: 'Precise non-destructive purity analysis conducted transparently in front of sellers.',
  },
  {
    icon: Landmark,
    title: 'Pledged Gold Support',
    text: 'Assistance with releasing pledged jewellery to help individuals secure stronger resale value.',
  },
  {
    icon: MapPin,
    title: 'Multiple Branches Available',
    text: 'Extensive branch presence across the state ensures convenient access for nearby sellers.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent & Fair Valuation',
    text: 'Clear explanations of purity, weight, and rate calculations support dependable payouts.',
  },
  {
    icon: BadgeCheck,
    title: 'Professional and Certified Staff',
    text: 'Trained evaluators provide expert guidance, secure handling, and respectful communication.',
  },
]

const processSteps = [
  [
    'Check the Gold Rate',
    'Review live gold prices so the valuation reflects current market conditions.',
  ],
  [
    'Choose Trusted Buyers',
    'Select buyers offering transparent testing, ethical conduct, and professional communication.',
  ],
  [
    'Purity Test with German XRF',
    'XRF machines analyse metal composition accurately without melting the jewellery.',
  ],
  [
    'Transparent Weight Check',
    'Jewellery is weighed on calibrated digital scales in front of the seller.',
  ],
  [
    'Get Final Offer & Payment',
    'Review the offer based on purity, weight, and live pricing, then receive immediate payment.',
  ],
] as const

type CityCount = {
  city: string
  total: string
}

type StateBranchLocationRow = {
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

export const dynamic = 'force-dynamic'

export default async function StateBranchesPage({
  params,
  searchParams,
}: {
  params: Promise<{ state: string }>
  searchParams: Promise<{ page?: string; search?: string }>
}) {
  const { state } = await params
  const stateConfig = getStatePageConfig(state)

  if (stateConfig && stateConfig.slug !== state.trim().toLowerCase()) {
    const { search } = await searchParams
    const query = search ? `?${new URLSearchParams({ search }).toString()}` : ''
    permanentRedirect(`/branches/${stateConfig.slug}/${query}`)
  }

  if (!stateConfig) {
    const city = await queryBranchCityBySlug(toBranchSlug(decodeURIComponent(state)))
    if (!city) notFound()

    const { page = '1', search = '' } = await searchParams
    const cityPath = `/branches/${encodeURIComponent(city.city)}`

    return (
      <BranchDirectory
        city={city.city}
        page={page}
        search={search}
        seoPath={cityPath}
        state={city.state}
      />
    )
  }

  const [cities, branchLocations] = await Promise.all([
    getStateCities(stateConfig),
    getStateBranchLocations(stateConfig),
  ])
  const branchCount = cities.reduce((total, city) => total + Number.parseInt(city.total, 10), 0)
  const stateBranchListHref = `/branches?state=${encodeURIComponent(stateConfig.label)}`
  const faqs = getFaqs(stateConfig.label)

  const seoPath = `/branches/${stateConfig.slug}`

  return (
    <>
      <StaticSeoScripts path={seoPath} />
      <main className="bg-white text-[#27211f]">
        <section className="overflow-hidden bg-[#fff8ef]">
          <div className="container grid items-center gap-9 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
                Attica branches · {stateConfig.label}
              </p>
              <h1 className="mt-3 text-4xl font-bold leading-[1.05] tracking-[-0.035em] text-neutral-950 md:text-6xl">
                Best Gold Buyers <span className="text-[#a80e15]">in {stateConfig.label}</span>
              </h1>
              <p className="mt-6 max-w-2xl text-sm leading-7 text-neutral-600 md:text-base">
                Selling gold in {stateConfig.label} becomes more reliable when individuals choose
                buyers who prioritise transparent valuation, scientific purity testing, and
                immediate settlement without hidden deductions.
              </p>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-neutral-600 md:text-base">
                Whether arranging emergency finances, redeeming pledged jewellery, or converting
                unused ornaments into cash, professional gold buyers focus on respectful
                communication, organised procedures, and dependable service.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link className={secondaryButtonClassName} href={stateBranchListHref}>
                  Find Nearest Branch <MapPin className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="relative aspect-square overflow-hidden bg-[#e5ad42]">
              <Image
                alt={`Attica Gold Company branch in ${stateConfig.label}`}
                className="object-cover"
                fill
                priority
                sizes="(min-width: 1024px) 44vw, 100vw"
                src={stateConfig.imageSrc}
              />
            </div>
          </div>
        </section>

        <section className="bg-[#951018] text-white">
          <div className="container grid grid-cols-2 md:grid-cols-4">
            {[
              [branchCount > 0 ? `${branchCount}+` : 'Multiple', `${stateConfig.label} branches`],
              [cities.length > 0 ? `${cities.length}+` : 'Across', 'Cities served'],
              ['German XRF', 'Purity testing'],
              ['Instant', 'Payment options'],
            ].map(([value, label]) => (
              <div className="px-4 py-6 text-center" key={label}>
                <strong className="block text-xl font-bold text-[#ffd675] md:text-2xl">
                  {value}
                </strong>
                <span className="mt-1 block text-xs text-red-100 sm:text-sm">{label}</span>
              </div>
            ))}
          </div>
        </section>

        {cities.length > 0 ? (
          <section className="bg-white py-14 md:py-20">
            <div className="container grid gap-9 lg:grid-cols-[0.38fr_0.62fr] lg:gap-14">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                  Branch network
                </p>
                <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
                  Find a gold buying branch in {stateConfig.label}
                </h2>
                <p className="mt-5 text-sm leading-7 text-neutral-600">
                  Multiple accessible branches across {stateConfig.label} allow comfortable walk-ins
                  and efficient transactions without extended travel requirements.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {cities.map(({ city, total }) => (
                  <Link
                    className="group flex min-h-24 flex-col justify-between bg-[#fff3e4] p-4 text-neutral-950 transition-colors hover:bg-[#e5ad42]"
                    href={`${getBranchCityPath(stateConfig.label, city)}/`}
                    key={city}
                  >
                    <MapPin className="h-5 w-5 text-[#a80e15]" />
                    <span className="mt-4 flex items-end justify-between gap-2">
                      <strong className="text-sm">{city}</strong>
                      <span className="text-xs text-neutral-500">{total}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {branchLocations.length > 0 ? (
          <section className="bg-[#fff8ef] py-14 md:py-20">
            <div className="container">
              <div className="mb-8 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                  Branch map
                </p>
                <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
                  {stateConfig.label} Attica branches on map
                </h2>
                <p className="mt-4 text-sm leading-7 text-neutral-600">
                  View all active Attica Gold Company branches across {stateConfig.label} and open
                  directions from the branch marker.
                </p>
              </div>
              <ActiveBranchesMap
                branches={branchLocations}
                title={`All Active ${stateConfig.label} Branch Locations`}
              />
            </div>
          </section>
        ) : null}

        <section className="bg-white py-14 md:py-20">
          <div className="container">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                Gold services
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
                Services offered by gold buyers in {stateConfig.label}
              </h2>
            </div>
            <div className="mt-9 grid gap-3 md:grid-cols-2">
              {services.map(({ text, title }, index) => (
                <article
                  className={
                    index % 2 === 0
                      ? 'bg-[#e5ad42] p-6 sm:p-8'
                      : 'bg-[#951018] p-6 text-white sm:p-8'
                  }
                  key={title}
                >
                  <span
                    className={
                      index % 2 === 0
                        ? 'text-xs font-bold text-[#8f0d13]'
                        : 'text-xs font-bold text-[#ffd675]'
                    }
                  >
                    0{index + 1}
                  </span>
                  <h3 className="mt-4 text-xl font-bold">{title}</h3>
                  <p
                    className={
                      index % 2 === 0
                        ? 'mt-3 text-sm leading-7 text-[#63442e]'
                        : 'mt-3 text-sm leading-7 text-red-100'
                    }
                  >
                    {text}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-white py-14 md:py-20">
          <div className="container grid gap-10 lg:grid-cols-[0.38fr_0.62fr] lg:gap-14">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                Before you visit
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950">
                Documents required for selling gold in {stateConfig.label}
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {documents.map(({ icon: Icon, text, title }) => (
                <article className="bg-[#f3f1ed] p-5" key={title}>
                  <Icon className="h-6 w-6 text-[#a80e15]" />
                  <h3 className="mt-5 font-bold text-neutral-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#8f0d13] py-14 text-white md:py-20">
          <div className="container grid gap-10 lg:grid-cols-[0.38fr_0.62fr] lg:gap-14">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd675]">
                Why Attica
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight text-white md:text-4xl">
                Why Attica Gold Company is a trusted gold buyer in {stateConfig.label}
              </h2>
            </div>
            <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {reasons.map(({ icon: Icon, text, title }) => (
                <article className="flex gap-4" key={title}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#e5ad42] text-[#681016]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-red-100">{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#fff8ef] py-14 md:py-20">
          <div className="container">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                Sell gold in {stateConfig.label}
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
                Process to sell gold in {stateConfig.label}
              </h2>
            </div>
            <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {processSteps.map(([title, text], index) => (
                <article className="bg-white p-5" key={title}>
                  <span className="text-xs font-bold text-[#a80e15]">0{index + 1}</span>
                  <h3 className="mt-4 font-bold text-neutral-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <FAQSectionsForPath
          path={seoPath}
          variables={{ state: stateConfig.label }}
          fallback={
            <section className="bg-[#f3f1ed] py-14 md:py-20">
              <div className="container">
                <div className="text-center">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                    FAQs
                  </p>
                  <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
                    FAQs about gold buyers in {stateConfig.label}
                  </h2>
                </div>
                <div className="mx-auto mt-9 grid max-w-5xl gap-3 md:grid-cols-2">
                  {faqs.map(([question, answer]) => (
                    <details className="group bg-white px-5 py-4" key={question}>
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-neutral-950">
                        {question}
                        <span className="text-lg text-[#9f0d14] transition-transform group-open:rotate-45">
                          +
                        </span>
                      </summary>
                      <p className="mt-3 text-sm leading-6 text-neutral-600">{answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          }
        />

        <section className="bg-[#e5ad42] py-12">
          <div className="container flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-2xl font-bold text-[#351707] md:text-3xl">
                Contact the top gold buyer in {stateConfig.label}
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-[#63442e]">
                Choosing a reputed gold buyer ensures secure evaluation, transparent pricing, and
                immediate financial settlement.
              </p>
            </div>
            <Link className={primaryButtonClassName} href={stateBranchListHref}>
              Find a {stateConfig.label} Branch <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
    </>
  )
}

async function getStateCities(stateConfig: StatePageConfig) {
  try {
    const tableResult = await pool.query<{ branches_table: string | null }>(
      `SELECT to_regclass('public.branches')::text AS branches_table`,
    )

    if (!tableResult.rows[0]?.branches_table) {
      return []
    }

    const result = await pool.query<CityCount>(
      `SELECT trim(city) AS city, COUNT(*)::text AS total
       FROM branches
       WHERE status = 1
         AND lower(trim(state)) = ANY($1::text[])
         AND city IS NOT NULL
         AND trim(city) <> ''
       GROUP BY trim(city)
       ORDER BY trim(city) ASC`,
      [stateConfig.filterStates],
    )

    return result.rows
  } catch {
    return []
  }
}

async function getStateBranchLocations(stateConfig: StatePageConfig): Promise<BranchMapLocation[]> {
  try {
    const tableResult = await pool.query<{ branches_table: string | null }>(
      `SELECT to_regclass('public.branches')::text AS branches_table`,
    )

    if (!tableResult.rows[0]?.branches_table) {
      return []
    }

    const result = await pool.query<StateBranchLocationRow>(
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
         AND lower(trim(state)) = ANY($1::text[])
         AND latitude IS NOT NULL
         AND trim(latitude) <> ''
         AND longitude IS NOT NULL
         AND trim(longitude) <> ''
       ORDER BY trim(city) ASC, branch_name ASC, branch_id ASC`,
      [stateConfig.filterStates],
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

function getStatePageConfig(stateSlug: string) {
  const normalized = stateSlug.trim().toLowerCase()
  return statePages.find(
    (statePage) => statePage.slug === normalized || statePage.aliases.includes(normalized),
  )
}

function getFaqs(stateLabel: string) {
  return [
    [
      `What documents are required to sell gold in ${stateLabel}?`,
      'Most gold buyers require basic identification such as Aadhaar, PAN card, or voter ID. Purchase bills are generally not mandatory for inherited or older jewellery.',
    ],
    [
      `Do gold buyers in ${stateLabel} accept broken jewellery?`,
      'Yes. Pricing depends on measurable purity and weight rather than physical condition, and XRF testing allows accurate assessment without melting ornaments.',
    ],
    [
      `How is gold purity tested in ${stateLabel}?`,
      'Professional gold buyers use German XRF machines to test purity accurately without melting jewellery. The results are displayed openly to sellers.',
    ],
    [
      'How quickly is payment made after selling gold?',
      'Payment is provided immediately after the seller accepts the final valuation, through cash, UPI transfer, or direct bank deposit.',
    ],
  ] as const
}

const primaryButtonClassName =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#8f0d13] px-6 text-sm font-bold text-white'

const secondaryButtonClassName =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md bg-white px-6 text-sm font-bold text-[#8f0d13]'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>
}): Promise<Metadata> {
  const { state } = await params
  const stateConfig = getStatePageConfig(state)
  if (!stateConfig) {
    const city = await queryBranchCityBySlug(toBranchSlug(decodeURIComponent(state)))
    if (!city) return {}

    const cityPath = `/branches/${encodeURIComponent(city.city)}`
    return buildStaticSeoMetadata(cityPath, {
      description: `Find Attica Gold Company branches in ${city.city}, ${city.state}, for transparent gold valuation, German XRF purity testing and instant payment.`,
      title: `Gold Buyers in ${city.city}, ${city.state} | Attica Branches`,
    })
  }

  const stateLabel = stateConfig.label
  const seoPath = `/branches/${stateConfig.slug}`

  return buildStaticSeoMetadata(seoPath, {
    title: `Best Gold Buyers in ${stateLabel} | Attica Gold Company`,
    description: `Find Attica Gold Company branches in ${stateLabel} for transparent gold valuation, German XRF purity testing, pledged gold assistance, and instant payment.`,
  })
}
