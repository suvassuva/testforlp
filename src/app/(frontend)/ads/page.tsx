import type { Metadata } from 'next'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { SubmitOnceButton } from '@/components/SubmitOnceButton'
import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { withNoIndex } from '@/lib/noIndexMetadata'
import { getUserFormProfile } from '@/lib/userFormProfile'
import type { ReactNode } from 'react'
import {
  BadgeCheck,
  Banknote,
  Building2,
  CheckCircle2,
  Gift,
  LockKeyhole,
  ShieldCheck,
  Star,
  Trophy,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react'

import { GoogleReviewsSection } from '@/components/GoogleReviews/section'
import { FaqAccordion } from '../lp/FaqAccordion'
import { InvisibleTurnstile } from '@/components/InvisibleTurnstile'

type SearchParams = Promise<{
  adgroupid?: string
  contact?: string
  gclid?: string
  keyword?: string
  utm_campaign?: string
  utm_source?: string
  utm_term?: string
}>

const tickerItems = [
  '200+ Branches Pan India',
  '1 Crore+ Happy Customers',
  'GST Bill Provided',
  'India No.1 Gold Buyer',
  'Best Market Rate Guaranteed',
  'Instant Cash Payment',
  'BIS Certified Testing',
  '100% Transparent Process',
]

const trustBadges = ['RBI Approved', 'BIS Certified', 'ISO 9001:2015', '12+ Years']

const states = [
  { label: 'Karnataka', value: 'Karnataka' },
  { label: 'Telangana', value: 'Telangana' },
  { label: 'Tamil Nadu', value: 'Tamilnadu' },
  { label: 'Andhra Pradesh', value: 'Andhra Pradesh' },
  { label: 'Pondicherry', value: 'Pondicherry' },
]

const features = [
  {
    icon: Building2,
    title: 'RBI-Certified Evaluators',
    text: 'Our appraisers follow strict RBI guidelines for fair and professional gold valuation, ensuring you always get the right price.',
  },
  {
    icon: ShieldCheck,
    title: 'BIS-Approved Testing',
    text: 'Advanced XRF karatmeter technology ensures 100% accuracy without damaging your jewellery. Watch the test live in front of you.',
  },
  {
    icon: TrendingUp,
    title: 'Market-Linked Pricing',
    text: 'We offer real-time live market rates to ensure you get the maximum value for your gold. No hidden charges ever.',
  },
  {
    icon: Zap,
    title: 'Instant Payment',
    text: 'Immediate cash, IMPS, NEFT, or RTGS bank transfers within minutes of valuation. Walk in and walk out with money.',
  },
  {
    icon: BadgeCheck,
    title: '200+ Branches',
    text: 'Conveniently located branches across South India to serve you better and faster. Always near you when you need us.',
  },
  {
    icon: Users,
    title: '1 Crore+ Customers',
    text: 'Join over 10 million satisfied customers who trust Attica for their financial needs. India most trusted gold buyer.',
  },
]

const services = [
  {
    icon: Gift,
    title: 'Sell Gold for Cash',
    subtitle:
      'Get the best price for your gold jewellery, coins or ornaments with instant payment.',
    points: [
      'Check live gold prices at our branch',
      'Watch purity testing live on XRF machine',
      'Receive fair market-linked value offer',
      'Get instant cash or bank transfer payment',
      'Walk out with confidence and full receipt',
    ],
  },
  {
    icon: LockKeyhole,
    title: 'Release Pledged Gold',
    subtitle:
      'Close your gold loan and regain ownership of your jewellery without stress or complications.',
    points: [
      'Share your pledge loan details with us',
      'We verify and settle outstanding loan',
      'Reclaim your jewellery securely',
      'Get fair gold value if you choose to sell',
      'Receive instant payment after evaluation',
    ],
  },
  {
    icon: Trophy,
    title: 'Gold Buying',
    subtitle: 'Professional, transparent, and swift gold buying service you can completely trust.',
    points: [
      'Purity tested openly using certified machines',
      'Valuation clearly explained step by step',
      'Live market pricing with no hidden deductions',
      'Gold handled with complete security',
      'Instant payment provided with GST receipt',
    ],
  },
  {
    icon: Banknote,
    title: 'Exchange Gold for Cash',
    subtitle: 'Turn your old or unused gold into immediate liquidity at the best market rates.',
    points: [
      'Bring any gold jewellery or ornament',
      'Non-destructive XRF purity testing done',
      'Weight measured on calibrated digital scale',
      'Transparent offer based on live rate',
      'Cash in hand within 30 minutes',
    ],
  },
]

const steps = [
  {
    number: '1',
    title: 'Visit Nearest Branch',
    text: 'Locate the nearest Attica branch using our locator. Walk in anytime 10 AM - 7 PM, no appointment needed.',
  },
  {
    number: '2',
    title: 'Gold Verification',
    text: 'We test your gold purity using advanced XRF machines in front of you, fully transparent and non-destructive.',
  },
  {
    number: '3',
    title: 'Get a Fair Offer',
    text: 'Based on live gold rates, we present a competitive price reflecting the true worth of your gold. No hidden fees.',
  },
  {
    number: '4',
    title: 'Instant Payment',
    text: 'Accept the offer and receive payment immediately through cash, NEFT, RTGS, or IMPS with a proper GST receipt.',
  },
]

const faqs: Array<[string, string]> = [
  [
    'What is the safest way to convert gold into money quickly?',
    'Selling gold safely begins with choosing a reputed buyer, verifying live market rates, and ensuring purity testing happens openly. Attica Gold Company provides transparent evaluation, secure handling, and immediate payment.',
  ],
  [
    'How quickly can I receive payment after gold evaluation?',
    'Once purity testing and weighing are completed, the final offer is presented immediately. If accepted, payment is processed within minutes through cash or secure digital transfer.',
  ],
  [
    'Does purity testing damage my jewellery?',
    'No. Modern XRF testing checks purity without melting, scratching, or altering your jewellery design.',
  ],
  [
    'What documents are required for selling gold?',
    'Carry a valid government-issued photo ID such as Aadhaar, PAN, driving license, voter ID, or passport.',
  ],
  [
    'Can I sell damaged or broken gold jewellery?',
    'Yes. Damaged, outdated, or broken ornaments still retain gold value based on purity and weight.',
  ],
  [
    'Are there any hidden charges during the transaction?',
    'No hidden charges. Every deduction, if applicable, is explained before you confirm the transaction.',
  ],
  [
    'What is the process for releasing pledged gold?',
    'Share your loan documents and outstanding amount. The team coordinates settlement and retrieves your jewellery securely.',
  ],
  [
    'Is selling gold legal and safe in India?',
    'Yes, selling personally owned gold is legal when proper identification and documentation are maintained.',
  ],
]

export const dynamic = 'force-dynamic'

export default async function AdsPage({ searchParams }: { searchParams: SearchParams }) {
  const [resolvedSearchParams, userProfile] = await Promise.all([
    searchParams,
    getUserFormProfile(),
  ])
  const {
    adgroupid = '',
    contact = '',
    gclid = '',
    keyword = '',
    utm_campaign = '',
    utm_source = '',
    utm_term = '',
  } = resolvedSearchParams

  return (
    <main className="bg-[#f7f7f7] text-[#25201e]">
      <StaticSeoScripts path="/ads" />
      <section className="bg-[#f3bf00] text-[#2c1700]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between overflow-hidden text-[10px] font-extrabold">
          {tickerItems.map((item) => (
            <span
              className="flex min-h-7 shrink-0 items-center border-r border-[#c79800] px-4"
              key={item}
            >
              {item}
            </span>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#430500] text-white">
        <div className="absolute inset-0 opacity-[0.14] [background-image:radial-gradient(#f1b900_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="container relative grid min-h-[430px] items-center gap-10 py-12 lg:grid-cols-[1fr_360px]">
          <div className="mx-auto max-w-[540px] lg:mx-0 lg:pl-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#c89814]/50 bg-[#6a140b] px-4 py-2 text-[11px] font-bold text-[#ffd746]">
              <Star className="h-3.5 w-3.5 fill-current" /> India&apos;s No.1 ISO-Certified Gold
              Buyer
            </div>
            <h1 className="mt-6 [font-family:var(--font-cormorant-garamond)] text-5xl font-bold leading-[0.96] tracking-normal md:text-6xl">
              Sell Your Gold for <span className="text-[#ffd400]">Instant Cash</span> -
              <br />
              Highest Rate Today
            </h1>
            <p className="mt-5 max-w-[430px] text-sm leading-6 text-[#f3d6d2]">
              BIS-Certified. RBI-Approved. Cash in 30 Minutes. Get transparent valuation and spot
              payment for your ornaments across 200+ branches.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {trustBadges.map((badge) => (
                <span
                  className="rounded bg-white/12 px-3 py-1.5 text-[10px] font-bold text-white ring-1 ring-white/10"
                  key={badge}
                >
                  {badge}
                </span>
              ))}
            </div>
            <div className="mt-7 grid max-w-[340px] grid-cols-3 gap-6">
              {[
                ['200+', 'Branches Pan India'],
                ['1Cr+', 'Happy Customers'],
                ['12+', 'Years of Trust'],
              ].map(([value, label]) => (
                <div key={value}>
                  <strong className="block text-2xl font-extrabold text-[#ffd400]">{value}</strong>
                  <span className="text-[10px] font-semibold text-[#d9aaa4]">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mx-auto w-full max-w-[360px] rounded-lg bg-white p-6 text-[#25201e] shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
            <div className="text-center">
              <h2 className="[font-family:var(--font-cormorant-garamond)] text-2xl font-bold">
                Get Instant Valuation
              </h2>
              <p className="mt-1 text-[11px] text-neutral-500">
                Free evaluation - No obligation - Instant offer
              </p>
            </div>
            <form action="/api/contacts" className="mt-5 grid gap-3" method="post">
              <input name="form" type="hidden" value="Ads Page" />
              <input name="branchId" type="hidden" value="" />
              <input name="gclid" type="hidden" value={gclid} />
              <input name="utm_source" type="hidden" value={utm_source} />
              <input name="utm_campaign" type="hidden" value={utm_campaign} />
              <input name="keyword" type="hidden" value={keyword || utm_term} />
              <input name="adgroupid" type="hidden" value={adgroupid} />
              <input name="redirectTo" type="hidden" value="/ads#ads-valuation-form" />
              {contact === 'success' ? (
                <ToastMessageOnLoad description="Thank you. Your request has been submitted successfully." />
              ) : null}
              {contact === 'captcha' ? (
                <div className="rounded border border-yellow-200 bg-yellow-50 px-3 py-2 text-xs font-bold text-yellow-900">
                  We couldn&apos;t confirm you&apos;re not a bot. Please wait a moment and submit again.
                </div>
              ) : null}
              {contact === 'invalid' ? (
                <div className="rounded border border-yellow-200 bg-yellow-50 px-3 py-2 text-xs font-bold text-yellow-900">
                  Please fill all required details.
                </div>
              ) : null}
              <div className="grid gap-3 scroll-mt-24" id="ads-valuation-form">
                <input
                  className={fieldClassName}
                  defaultValue={userProfile?.name}
                  name="name"
                  placeholder="Full Name"
                  required
                  type="text"
                />
                <input
                  className={fieldClassName}
                  defaultValue={userProfile?.phone}
                  name="contact"
                  placeholder="Phone Number"
                  required
                  type="tel"
                />
                <select className={fieldClassName} defaultValue="" name="state" required>
                  <option disabled value="">
                    Select State
                  </option>
                  {states.map((state) => (
                    <option key={state.value} value={state.value}>
                      {state.label}
                    </option>
                  ))}
                </select>
              </div>
              <SubmitOnceButton className="h-10 rounded-full bg-[#d10000] text-xs font-extrabold text-white transition hover:bg-[#a90000]">
                Submit
              </SubmitOnceButton>
              <p className="text-center text-[10px] text-neutral-400">
                Your information is 100% safe & secure
              </p>
              <InvisibleTurnstile />
            </form>
          </div>
        </div>
      </section>

      <LandingSection
        eyebrow="WHY CHOOSE US"
        text="Selling gold should feel safe, simple, and rewarding. We focus on trusted evaluation, fair pricing, fast service, and reliable support throughout your journey."
        title={
          <>
            Why Attica is the <span>Best Gold Buyer</span> in India
          </>
        }
      >
        <div className="mx-auto mt-10 grid max-w-[980px] gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, text, title }) => (
            <article
              className="rounded-md border border-neutral-200 bg-white p-6 shadow-sm"
              key={title}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#ffe7e7] text-[#ce1717]">
                <Icon className="h-5 w-5" strokeWidth={1.7} />
              </div>
              <h3 className="mt-4 text-sm font-extrabold">{title}</h3>
              <p className="mt-2 text-xs leading-5 text-neutral-500">{text}</p>
            </article>
          ))}
        </div>
      </LandingSection>

      <LandingSection
        eyebrow="OUR SERVICES"
        text="Comprehensive gold services designed to give you maximum value, transparency, and peace of mind."
        title={
          <>
            Services <span>Offered</span> by Attica Gold
          </>
        }
      >
        <div className="mx-auto mt-10 grid max-w-[980px] gap-6 lg:grid-cols-2">
          {services.map(({ icon: Icon, points, subtitle, title }) => (
            <article
              className="overflow-hidden rounded-md bg-white shadow-[0_12px_30px_rgba(0,0,0,0.12)]"
              key={title}
            >
              <div className="relative overflow-hidden bg-[#cf0000] px-6 py-5 text-white">
                <div className="absolute -bottom-10 -right-8 h-24 w-24 rounded-full bg-[#ff4a20]/70" />
                <Icon className="relative h-7 w-7 text-[#ffd400]" />
                <h3 className="relative mt-2 [font-family:var(--font-cormorant-garamond)] text-2xl font-bold">
                  {title}
                </h3>
                <p className="relative mt-1 text-xs leading-5 text-red-50">{subtitle}</p>
              </div>
              <ul className="space-y-3 px-6 py-5">
                {points.map((point) => (
                  <li
                    className="flex items-start gap-3 border-b border-neutral-100 pb-2 text-xs text-neutral-600"
                    key={point}
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 fill-[#ffd400] text-[#8f6800]" />
                    {point}
                  </li>
                ))}
              </ul>
              <a
                className="mb-5 ml-6 inline-flex text-xs font-extrabold text-[#cf0000]"
                href="#ads-valuation-form"
              >
                Learn More -
              </a>
            </article>
          ))}
        </div>
      </LandingSection>

      <section className="bg-[#3b0300] py-20 text-white">
        <div className="container">
          <SectionHeader
            eyebrow="SIMPLE PROCESS"
            inverse
            text="Selling your gold is easy and stress-free. Follow these four simple steps for a smooth and transparent experience."
            title="How It Works"
          />
          <div className="relative mx-auto mt-14 grid max-w-[980px] gap-9 md:grid-cols-4">
            <div className="absolute left-[12%] right-[12%] top-8 hidden border-t-2 border-[#f1c400] md:block" />
            {steps.map(({ number, text, title }) => (
              <div className="relative text-center" key={number}>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#ffd400] text-lg font-extrabold text-[#3b0300] shadow-[0_0_0_8px_rgba(255,212,0,0.08)]">
                  {number}
                </div>
                <h3 className="mt-5 text-sm font-extrabold text-white">{title}</h3>
                <p className="mt-2 text-[11px] leading-5 text-red-100">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <GoogleReviewsSection />

      <LandingSection
        eyebrow="FAQS"
        text="Everything you need to know about selling gold with Attica Gold Company."
        title={
          <>
            Frequently Asked <span>Questions</span>
          </>
        }
      >
        <FaqAccordion faqs={faqs} />
      </LandingSection>

    </main>
  )
}

function LandingSection({
  children,
  eyebrow,
  text,
  title,
}: {
  children: ReactNode
  eyebrow: string
  text: string
  title: ReactNode
}) {
  return (
    <section className="py-18">
      <div className="container">
        <SectionHeader eyebrow={eyebrow} text={text} title={title} />
        {children}
      </div>
    </section>
  )
}

function SectionHeader({
  eyebrow,
  inverse = false,
  text,
  title,
}: {
  eyebrow: string
  inverse?: boolean
  text: string
  title: ReactNode
}) {
  return (
    <div className="mx-auto max-w-[620px] text-center">
      <span className="rounded-full bg-[#fff0b8] px-3 py-1 text-[10px] font-extrabold tracking-[0.18em] text-[#d19a00]">
        {eyebrow}
      </span>
      <h2
        className={`mt-4 [font-family:var(--font-cormorant-garamond)] text-4xl font-bold leading-tight ${
          inverse ? 'text-white' : 'text-[#232323]'
        } [&_span]:text-[#c80000]`}
      >
        {title}
      </h2>
      <p
        className={`mx-auto mt-3 max-w-[450px] text-xs leading-5 ${inverse ? 'text-red-100' : 'text-neutral-500'}`}
      >
        {text}
      </p>
    </div>
  )
}

const fieldClassName =
  'h-9 rounded border border-neutral-200 bg-white px-3 text-xs text-neutral-700 outline-none transition placeholder:text-neutral-400 focus:border-[#d10000] focus:ring-2 focus:ring-[#d10000]/10'

const fallbackMetadata: Metadata = {
  title: 'Sell Gold for Instant Cash | Attica Gold Company',
  description:
    'Get instant gold valuation, transparent purity testing, highest market-linked rates, and fast payment at Attica Gold Company.',
}

export async function generateMetadata(): Promise<Metadata> {
  return withNoIndex(await buildStaticSeoMetadata('/ads', fallbackMetadata))
}
