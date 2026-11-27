import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Building2,
  Clock3,
  Coins,
  CreditCard,
  ExternalLink,
  FileText,
  Landmark,
  MapPin,
  Scale,
  ShieldCheck,
} from 'lucide-react'

import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import { FAQSection } from '@/blocks/FAQ/Section'
import type { ResolvedFAQSet } from '@/lib/faqSets'
import type { UserFormProfile } from '@/lib/userFormProfile'
import { ActiveBranchesMap, type BranchMapLocation } from '../contact-us/ActiveBranchesMap'
import type { BranchDetail, EnquiryTracking } from './branchDetail'

const services = [
  {
    title: 'Gold jewellery selling',
    text: 'Sell chains, bangles, rings, earrings, and necklaces through visible purity testing, calibrated weighing, and live-rate valuation.',
  },
  {
    title: 'Gold coins and bars',
    text: 'Coins and bullion receive transparent pricing based on verified purity, exact weight, and current market movement.',
  },
  {
    title: 'Doorstep evaluation',
    text: 'Request a convenient gold evaluation with trained professionals, clear pricing, and quick settlement support.',
  },
  {
    title: 'Pledged gold assistance',
    text: 'Get help releasing jewellery pledged with banks or finance companies before evaluating it for a stronger resale return.',
  },
]

const documents = [
  {
    icon: CreditCard,
    title: 'Aadhaar card',
    text: 'Carry your Aadhaar card for a quick KYC check.',
  },
  {
    icon: FileText,
    title: 'Address proof',
    text: 'Local address proof may be requested when an invoice is unavailable.',
  },
  {
    icon: BadgeCheck,
    title: 'Photo ID',
    text: 'A valid government photo ID helps complete verification smoothly.',
  },
]

const trustReasons = [
  {
    icon: Banknote,
    title: 'Instant payment',
    text: 'Receive payment through cash, UPI, or secure bank transfer after valuation.',
  },
  {
    icon: Scale,
    title: 'German XRF testing',
    text: 'Non-destructive purity testing is completed openly in front of you.',
  },
  {
    icon: Landmark,
    title: 'Pledged gold support',
    text: 'Specialists help release pledged jewellery and explain the next steps.',
  },
  {
    icon: Building2,
    title: '200+ branches',
    text: 'A wide branch network makes professional evaluation easier to access.',
  },
  {
    icon: Coins,
    title: 'Fair valuation',
    text: 'Purity, weight, and rate calculations are explained before you decide.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure process',
    text: 'Experienced staff handle every ornament carefully and respectfully.',
  },
]

const guideSections = [
  {
    title: 'Why do people sell gold?',
    text: 'Gold can provide immediate liquidity for medical costs, education, debt repayment, household needs, or other important financial goals.',
    points: [
      'Manage emergency or unplanned expenses',
      'Clear debts without taking another loan',
      'Release and resell pledged jewellery',
      'Convert damaged or unused ornaments into cash',
    ],
  },
  {
    title: 'How the gold-selling process works in {branch}',
    text: 'A professional evaluation should be simple, visible, and easy to understand from the first purity reading to final payment.',
    points: [
      'Check the current live gold rate',
      'Test purity with German XRF technology',
      'Confirm weight on a calibrated digital scale',
      'Review the final offer and choose a payment method',
    ],
  },
  {
    title: 'How to get the best value in {branch}',
    text: 'The strongest offer comes from accurate testing, transparent calculations, and a buyer who clearly explains every deduction.',
    points: [
      'Monitor current gold-price movement',
      'Choose non-destructive XRF testing',
      'Ask for purity, weight, and rate calculations',
      'Confirm there are no hidden charges',
    ],
  },
  {
    title: 'Choosing a trusted gold buyer in {city}',
    text: 'Reputation, testing quality, payment speed, accessibility, and clear communication all matter when selecting where to sell.',
    points: [
      'Review the buyer’s local presence and reputation',
      'Prefer visible purity and weight checks',
      'Compare offers using the same live rate',
      'Choose a nearby branch with trained evaluators',
    ],
  },
]

export function BranchDetailView({
  activeBranchLocations,
  branch,
  branchFAQSet,
  branchHref,
  exportedBranchImage,
  tracking,
  userProfile,
}: {
  activeBranchLocations: BranchMapLocation[]
  branch: BranchDetail
  branchFAQSet: ResolvedFAQSet
  branchHref: string
  contactStatus: string
  exportedBranchImage: string | null
  tracking: EnquiryTracking
  userProfile?: UserFormProfile | null
}) {
  const branchTitle = branch.branch_name || `${branch.area} Branch`
  const city = branch.city
  const defaultStoreImage = getBranchStoreImageSrc(branch.state)
  const storeImage = exportedBranchImage || defaultStoreImage
  const address = [branch.addressline, branch.area, branch.city, branch.state, branch.pincode]
    .filter(Boolean)
    .join(', ')
  const mapQuery =
    branch.latitude && branch.longitude ? `${branch.latitude},${branch.longitude}` : address
  const mapHref = getBranchMapHref(branch.url, mapQuery)
  return (
    <main className="bg-white text-[#27211f]">
      <section className="bg-[#fff8ef]">
        <div className="container grid items-center gap-10 py-8 md:py-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16 lg:py-12">
          <div>
            <nav className="flex flex-wrap items-center gap-2 text-xs font-semibold text-neutral-500">
              <Link className="hover:text-[#9f0d14]" href="/">
                Home
              </Link>
              <span>/</span>
              <Link className="hover:text-[#9f0d14]" href="/branches">
                Branches
              </Link>
              <span>/</span>
              <span>{branch.state}</span>
            </nav>
            <p className="mt-8 text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
              Attica Gold Company · {branchTitle}
            </p>
            <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-[1.04] tracking-[-0.035em] text-neutral-950 md:text-6xl">
              Sell gold with confidence <span className="text-[#a80e15]">in {branchTitle}</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-neutral-600">
              Get a transparent gold valuation with German XRF purity testing, calibrated weighing,
              live market-rate pricing, and immediate payment at our {branchTitle} branch.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#8f0d13] px-6 text-sm font-bold text-white"
                href="#branch-contact-form"
              >
                Request a callback <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-9 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
              {['No melting required', 'No hidden charges', 'Payment in minutes'].map((item) => (
                <div className="flex items-center gap-2 font-semibold text-neutral-700" key={item}>
                  <BadgeCheck className="h-5 w-5 shrink-0 text-[#a80e15]" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div
            className="w-full max-w-[460px] scroll-mt-24 justify-self-center bg-[#951018] p-6 text-white sm:p-8 lg:justify-self-end"
            id="branch-contact-form"
          >
            <h2 className="text-3xl font-bold leading-tight">Get your free gold valuation</h2>
            <p className="mt-3 text-sm leading-6 text-red-100">
              Our {branchTitle} team will contact you and help plan your branch visit.
            </p>
            <div className="mt-7">
              <ValuationLeadForm
                area={branch.area}
                branchId={branch.branch_id}
                branchName={branchTitle}
                buttonLabel="Request callback"
                city={branch.city}
                formName="Branch"
                lockedState={branch.state}
                privacyText="No obligation. Your details stay private."
                redirectTo={`${branchHref}#branch-contact-form`}
                showGoldType
                tracking={{
                  adgroupid: tracking.adgroupid || '',
                  gclid: tracking.gclid || '',
                  keyword: tracking.keyword || tracking.utm_term || '',
                  utmCampaign: tracking.utm_campaign || '',
                  utmSource: tracking.utm_source || '',
                }}
                userProfile={userProfile}
                variant="branch"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#951018] text-white">
        <div className="container grid grid-cols-2 md:grid-cols-4">
          {[
            ['German XRF', 'Purity testing'],
            ['Live rate', 'Market-aligned value'],
            ['Instant', 'Payment options'],
            ['200+', 'Attica branches'],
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

      <section className="bg-[#fff8ef] py-14 md:py-20">
        <div className="container">
          <div className="mb-8 max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              Branch network
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
              Find {branchTitle} among all Attica locations
            </h2>
            <p className="mt-4 text-sm leading-7 text-neutral-600 md:text-base">
              The highlighted pin marks this branch. Select any other pin to view its address and
              branch page.
            </p>
          </div>
          <div className="grid overflow-hidden bg-white lg:grid-cols-2">
            <div className="relative min-h-[360px] bg-[#e5ad42] lg:min-h-full">
              <Image
                alt={`Attica Gold Company storefront for ${branch.state}`}
                className="object-contain"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                src={defaultStoreImage}
              />
            </div>
            <ActiveBranchesMap
              branches={activeBranchLocations}
              flat
              highlightedBranchId={branch.branch_id}
              openHighlightedPopup={false}
              showHeader={false}
              title={`${branchTitle} on the Attica branch map`}
            />
          </div>
        </div>
      </section>

      <section className="bg-white py-14 md:py-20">
        <div className="container">
          <div className="grid items-stretch lg:grid-cols-2">
            <div className="relative min-h-[360px] bg-[#e5ad42] sm:min-h-[420px] lg:min-h-full">
              <Image
                alt={`Attica Gold Company ${branchTitle}`}
                className="object-cover"
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                src={storeImage}
                unoptimized
              />
            </div>
            <div className="flex flex-col justify-center bg-[#fff3e4] p-7 sm:p-10 lg:p-14">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                Visit the branch
              </p>
              <h2 className="mt-3 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
                Attica Gold Company in {branchTitle}
              </h2>
              <address className="mt-6 not-italic text-base leading-8 text-neutral-600">
                {address}
              </address>
              <div className="mt-7 space-y-4 text-sm text-neutral-700">
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#a80e15]" />
                  <span>Branch ID: {branch.branch_id || 'Attica branch'}</span>
                </div>
                <div className="flex gap-3">
                  <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[#a80e15]" />
                  <span>{branch.timings || 'Contact the branch for today’s opening hours'}</span>
                </div>
              </div>
              <div className="mt-8 flex flex-wrap gap-3">
                {mapHref ? (
                  <a
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#8f0d13] px-5 text-sm font-bold text-white"
                    href={mapHref}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Get directions <ExternalLink className="h-4 w-4" />
                  </a>
                ) : null}
                <Link
                  className="inline-flex h-11 items-center justify-center rounded-md bg-white px-5 text-sm font-bold text-[#8f0d13]"
                  href="/branches"
                >
                  Explore all branches
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#fff8ef] py-14 md:py-20">
        <div className="container">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              Gold services
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
              Everything you need to sell gold in {branchTitle}
            </h2>
            <p className="mt-4 text-sm leading-7 text-neutral-600 md:text-base">
              One transparent process for old jewellery, coins, bars, and pledged ornaments.
            </p>
          </div>
          <div className="mt-9 grid gap-3 md:grid-cols-2">
            {services.map(({ text, title }, index) => (
              <article
                className={
                  index % 2 === 0 ? 'bg-[#e5ad42] p-6 sm:p-8' : 'bg-[#951018] p-6 text-white sm:p-8'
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
        <div className="container grid gap-10 lg:grid-cols-[0.35fr_0.65fr] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              Before you visit
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950">
              Simple documents. Faster verification.
            </h2>
            <p className="mt-5 text-sm leading-7 text-neutral-600">
              A purchase invoice is usually not required. Bring a valid ID so the team can complete
              the transaction securely.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {documents.map(({ icon: Icon, text, title }) => (
              <article className="bg-[#f3f1ed] p-6" key={title}>
                <Icon className="h-7 w-7 text-[#a80e15]" />
                <h3 className="mt-6 font-bold text-neutral-950">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#8f0d13] py-14 text-white md:py-20">
        <div className="container grid gap-10 lg:grid-cols-[0.35fr_0.65fr] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd675]">
              Why Attica
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight md:text-4xl">
              A valuation process designed around trust
            </h2>
            <p className="mt-5 text-sm leading-7 text-red-100">
              See the test, understand the calculation, and decide only when the offer feels right.
            </p>
          </div>
          <div className="grid gap-x-9 gap-y-9 sm:grid-cols-2">
            {trustReasons.map(({ icon: Icon, text, title }) => (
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
        <div className="container grid gap-10 lg:grid-cols-[0.35fr_0.65fr] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              Local selling guide
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
              Make an informed gold-selling decision
            </h2>
            <p className="mt-5 text-sm leading-7 text-neutral-600">
              A concise guide to testing, pricing, and choosing a professional buyer in {city}.
            </p>
          </div>
          <div className="space-y-3">
            {guideSections.map((section, index) => (
              <details className="group bg-white px-5 py-5 sm:px-6" key={section.title}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5">
                  <span className="flex items-center gap-4">
                    <span className="text-xs font-bold text-[#a80e15]">0{index + 1}</span>
                    <span className="font-bold text-neutral-950">
                      {replaceLocation(section.title, branchTitle, city)}
                    </span>
                  </span>
                  <span className="text-xl text-[#9f0d14] transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <div className="pl-9 pt-4">
                  <p className="text-sm leading-7 text-neutral-600">
                    {replaceLocation(section.text, branchTitle, city)}
                  </p>
                  <ul className="mt-4 grid gap-2 text-sm text-neutral-600 sm:grid-cols-2">
                    {section.points.map((point) => (
                      <li className="flex gap-2" key={point}>
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#a80e15]" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      <FAQSection
        set={branchFAQSet}
        variables={{
          address,
          area: branch.area,
          branch: branchTitle,
          branchId: branch.branch_id,
          city,
          pincode: branch.pincode,
          state: branch.state,
          timings: branch.timings || '',
        }}
      />

      <section className="bg-[#e5ad42] py-12">
        <div className="container flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-2xl font-bold text-[#351707] md:text-3xl">
              Ready for a transparent gold valuation?
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-[#63442e]">
              Speak with the {branchTitle} team before you visit or request a convenient callback.
            </p>
          </div>
          <a
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#8f0d13] px-6 text-sm font-bold text-white"
            href="#branch-contact-form"
          >
            Request a callback <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
    </main>
  )
}

function replaceLocation(value: string, branch: string, city: string) {
  return value.replaceAll('{branch}', branch).replaceAll('{city}', city)
}

function getBranchMapHref(branchUrl: string | null, mapQuery: string) {
  const url = branchUrl?.trim()

  if (url) {
    return /^https?:\/\//i.test(url) ? url : `https://${url}`
  }

  return mapQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
    : ''
}

export function getBranchStoreImageSrc(state: string) {
  const normalized = state.trim().toLowerCase().replace(/\s+/g, ' ')
  if (normalized === 'andhra pradesh' || normalized === 'telangana') {
    return '/images/attica-gold-company-store-the-best-gold-buyer-telugu.png'
  }
  if (['tamilnadu', 'tamil nadu', 'pondicherry', 'puducherry'].includes(normalized)) {
    return '/images/attica-gold-company-store-the-best-gold-buyer-tamil.png'
  }
  return '/images/attica-gold-company-store-the-best-gold-buyer-kannada.webp'
}
