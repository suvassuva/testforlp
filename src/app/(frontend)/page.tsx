import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { BrandedVideoPlayer } from '@/components/BrandedVideoPlayer'
import { BlogInsights } from '@/components/BlogInsights'
import { FAQSectionsForPath } from '@/blocks/FAQ/Component'
import { GoogleReviewsSection } from '@/components/GoogleReviews/section'
import { HomeGoldRate } from '@/components/HomeGoldRate'
import { HomeGoldShop } from '@/components/HomeGoldShop'
import { ScrollReveal } from '@/components/ScrollReveal'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { HomeHeroCarousel, type HomeHeroSearchParams } from '@/components/HomeHeroCarousel'
import { HomeBranchFinder, HomeServiceExplorer } from '@/components/HomeServiceAndBranchFinder'
import { getUserFormProfile } from '@/lib/userFormProfile'
import { getRecommendedPosts } from '@/lib/recommendedPosts'
import {
  ArrowRight,
  BadgeIndianRupee,
  Banknote,
  Building2,
  Clock3,
  FileCheck2,
  MapPin,
  Medal,
  Scale,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react'

const trustStats = [
  { icon: Medal, value: '14+ Years', label: 'of Excellence' },
  { icon: Building2, value: '200+', label: 'Branches' },
  { icon: Users, value: '1.5 Crore+', label: 'Happy Customers' },
  { icon: BadgeIndianRupee, value: 'Highest Price', label: 'Guaranteed' },
  { icon: Clock3, value: 'Instant Payment', label: 'Within Minutes' },
]

const benefits = [
  {
    icon: BadgeIndianRupee,
    title: 'Highest Gold Rate',
    text: 'We guarantee the highest gold rate based on live market prices.',
  },
  {
    icon: Scale,
    title: '100% Transparency',
    text: 'No hidden charges. What we say is exactly what we pay.',
  },
  {
    icon: Banknote,
    title: 'Instant Payment',
    text: 'Receive immediate cash or a secure bank transfer.',
  },
  {
    icon: Search,
    title: 'Expert Evaluation',
    text: 'Advanced machines and trained experts assess your gold.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe & Secure',
    text: 'RBI-compliant processes and complete privacy at every step.',
  },
  {
    icon: Users,
    title: 'Trusted by Millions',
    text: 'A customer-first experience built over more than a decade.',
  },
]

const faqs = [
  [
    'How is the gold rate decided?',
    'Your offer is based on the live market rate, purity and net weight.',
  ],
  [
    'How will I get payment?',
    'Payment is made immediately through the available compliant payment methods.',
  ],
  [
    'What types of gold do you buy?',
    'We evaluate jewellery, ornaments, coins, broken gold and other gold items.',
  ],
  [
    'Is my gold safe during evaluation?',
    'Yes. Evaluation happens in front of you through a documented process.',
  ],
  [
    'Do you deduct any charges?',
    'Any applicable deductions are explained before you accept the final offer.',
  ],
  ['Do I need to bring documents?', 'Please carry a valid government-issued identity document.'],
]

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<HomeHeroSearchParams>
}) {
  const [resolvedSearchParams, userProfile, insights] = await Promise.all([
    searchParams,
    getUserFormProfile(),
    getRecommendedPosts({ count: 4 }),
  ])

  return (
    <main className="overflow-hidden bg-white text-[#27211f]">
      <StaticSeoScripts path="/" />
      <HomeHeroCarousel searchParams={resolvedSearchParams} userProfile={userProfile} />

      <section className="relative z-10 bg-[#f5f5f5] py-10 md:py-12">
        <div className="container">
          <div className="mb-7 flex items-center justify-center gap-5">
            <span className="hidden h-px max-w-[290px] flex-1 bg-[#e7ad48] sm:block" />
            <span className="hidden h-1.5 w-1.5 rotate-45 bg-[#e7ad48] sm:block" />
            <p className="text-center text-xs font-bold uppercase tracking-[0.28em] text-[#a80e15] sm:text-sm">
              Trusted by Millions Across India
            </p>
            <span className="hidden h-1.5 w-1.5 rotate-45 bg-[#e7ad48] sm:block" />
            <span className="hidden h-px max-w-[290px] flex-1 bg-[#e7ad48] sm:block" />
          </div>
          <div className="grid grid-cols-2 gap-y-8 md:grid-cols-3 lg:grid-cols-5 lg:gap-y-0">
            {trustStats.map(({ icon: Icon, value, label }, index) => (
              <ScrollReveal
                as="div"
                className="relative flex flex-col items-center px-3 text-center lg:[&:not(:last-child)]:border-r lg:[&:not(:last-child)]:border-neutral-200"
                delay={index * 70}
                key={value}
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#b71920] text-white">
                  <Icon className="h-8 w-8" strokeWidth={1.8} />
                </div>
                <strong className="mt-3 block text-lg font-bold leading-tight text-[#a80e15]">
                  {value}
                </strong>
                <span className="mt-1 max-w-32 text-sm leading-5 text-neutral-800">{label}</span>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <HomeGoldRate />

      <HomeGoldShop />

      <section className="relative overflow-hidden border-b border-[#f0e4d6] bg-[#fffdf9] py-14 md:py-16">
        <div className="container relative">
          <div className="mx-auto max-w-5xl text-center">
            <div className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.12em] text-[#cc8b24]">
              <span className="h-px w-16 bg-[#d7a04a]" />
              The Attica Advantage
              <span className="h-px w-16 bg-[#d7a04a]" />
            </div>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-neutral-950 md:text-4xl xl:text-5xl">
              Why Choose <span className="text-[#b90911]">Attica Gold Company</span>
            </h2>
            <div className="mt-5 flex items-center justify-center gap-0">
              <span className="h-px w-20 bg-[#e0ae55]" />
              <span className="h-2 w-2 rotate-45 bg-[#e0ae55]" />
              <span className="h-px w-20 bg-[#e0ae55]" />
            </div>
            <p className="mt-5 text-base leading-7 text-neutral-600 md:text-lg">
              Best value for your gold, backed by a secure and transparent process.
            </p>
          </div>

          <div className="mt-10 grid gap-7 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="relative hidden min-h-[570px] xl:block">
              <div className="absolute inset-x-8 bottom-0 h-[460px] rounded-b-[24px] rounded-t-[999px] bg-gradient-to-br from-[#c4151c] to-[#8e070c]" />
              <div className="absolute inset-0 z-10 translate-x-5 -translate-y-3">
                <Image
                  alt="Attica Gold Company gold valuation specialist"
                  className="scale-x-[-1] object-contain object-bottom"
                  fill
                  sizes="33vw"
                  src="/model.webp"
                />
              </div>

              <div className="absolute right-[-8px] top-[-28px] z-20 flex h-40 w-40 flex-col items-center justify-center text-center">
                <Image
                  alt="Award badge celebrating more than 1.5 crore happy Attica customers"
                  className="object-contain"
                  fill
                  sizes="160px"
                  src="/award.svg"
                />
                <div className="relative z-10 -mt-1 origin-center scale-x-[0.88] font-sans font-black tracking-tight">
                  <strong className="block text-[1.65rem] font-black leading-none text-[#292824]">
                    1.5 Cr+
                  </strong>
                  <span className="mt-1 block text-xs font-black uppercase leading-none text-[#292824]">
                    Happy
                  </span>
                  <span className="mt-0.5 block text-[10px] font-black uppercase leading-none text-[#292824]">
                    Customers
                  </span>
                </div>
              </div>

              <div className="absolute bottom-3 left-24 right-0 z-20 overflow-hidden rounded-xl border border-[#f2c45c] bg-white shadow-[0_8px_20px_rgba(86,5,10,.18)]">
                <div className="grid grid-cols-2 bg-gradient-to-r from-[#a30910] to-[#c31a20] px-2 py-2 text-white">
                  <div className="flex items-center justify-center gap-2 border-r border-white/35">
                    <MapPin className="h-7 w-7 text-[#ffd56f]" strokeWidth={1.5} />
                    <div>
                      <strong className="block text-xl leading-none">200+</strong>
                      <span className="text-sm font-bold uppercase">Branches</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <ShieldCheck className="h-7 w-7 text-[#ffd56f]" strokeWidth={1.5} />
                    <div>
                      <strong className="block text-xl leading-none">100%</strong>
                      <span className="text-sm font-bold uppercase">Safe &amp; Secure</span>
                    </div>
                  </div>
                </div>
                <a
                  className="flex w-full items-center justify-center bg-white px-2 py-2 font-[family-name:var(--font-poppins)] text-[1.4rem] font-extrabold tracking-[0.02em] text-black"
                  href="tel:+918880300300"
                >
                  Call : 8880 300 300
                </a>
              </div>
            </div>

            <div className="grid grid-cols-2 self-start gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-7">
              {benefits.map(({ icon: Icon, title, text }, index) => (
                <ScrollReveal
                  as="article"
                  className="group relative flex min-h-[200px] flex-col items-center justify-center overflow-hidden rounded-xl border border-[#dfad4d] bg-white p-3 text-center transition hover:-translate-y-1 hover:border-[#c98a20] sm:min-h-[250px] sm:p-4 lg:min-h-[271px]"
                  delay={index * 80}
                  key={title}
                >
                  <div className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full bg-[#b71920] text-[#ffd16d] sm:h-16 sm:w-16">
                    <Icon className="h-5 w-5 sm:h-8 sm:w-8" strokeWidth={1.8} />
                  </div>
                  <h3 className="relative z-10 mt-3 text-sm font-bold leading-tight text-neutral-900 sm:mt-5 sm:text-lg">
                    {title}
                  </h3>
                  <span className="relative z-10 my-2 h-0.5 w-6 bg-[#c5151c] sm:my-3 sm:w-8" />
                  <p className="relative z-10 max-w-[240px] text-[11px] leading-[1.45] text-neutral-600 sm:text-sm sm:leading-6">
                    {text}
                  </p>
                </ScrollReveal>
              ))}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-xl border border-[#f0e8df] bg-white sm:mt-8 xl:grid-cols-4">
            {[
              [Scale, 'Accurate Purity Check', 'German XRF Technology'],
              [FileCheck2, 'No Deductions', 'What you see is what you get'],
              [Clock3, '5 Minute Process', 'Fast, simple & hassle-free'],
              [Users, 'Customer First', 'Your trust is our strength'],
            ].map(([Icon, title, text], index) => {
              const FeatureIcon = Icon as typeof Scale
              return (
                <ScrollReveal
                  as="div"
                  className={`flex items-center gap-2 px-3 py-4 sm:gap-4 sm:px-6 sm:py-5 ${index < 3 ? 'xl:border-r xl:border-[#ead8c8]' : ''}`}
                  delay={index * 70}
                  key={title as string}
                >
                  <FeatureIcon
                    className="h-6 w-6 shrink-0 text-[#e7ad42] sm:h-9 sm:w-9"
                    strokeWidth={1.5}
                  />
                  <div>
                    <strong className="block text-[11px] leading-tight text-[#b71920] sm:text-sm">
                      {title as string}
                    </strong>
                    <span className="mt-1 block text-[10px] leading-tight text-neutral-500 sm:text-xs">
                      {text as string}
                    </span>
                  </div>
                </ScrollReveal>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-[linear-gradient(to_bottom,#fffaf5_0%,#fffaf5_58%,#a80e15_58%,#a80e15_100%)] py-14 md:py-16">
        <div className="container">
          <div className="mx-auto max-w-3xl pb-9 text-center lg:pb-11">
            <div className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.12em] text-[#cc8b24]">
              <span className="h-px w-16 bg-[#d7a04a]" />
              The Attica Promise
              <span className="h-px w-16 bg-[#d7a04a]" />
            </div>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-neutral-950 md:text-4xl xl:text-5xl">
              Your Gold Deserves <span className="text-[#a80e15]">Expert Care</span>
            </h2>
            <div className="mt-5 flex items-center justify-center">
              <span className="h-px w-20 bg-[#e0ae55]" />
              <span className="h-2 w-2 rotate-45 bg-[#e0ae55]" />
              <span className="h-px w-20 bg-[#e0ae55]" />
            </div>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-neutral-600 md:text-lg">
              Discover a gold-selling experience built around transparent evaluation, clear
              communication, and a secure process from start to finish.
            </p>
          </div>

          <div className="w-full overflow-hidden rounded-xl shadow-[0_18px_45px_rgba(72,5,9,.22)]">
            <BrandedVideoPlayer />
          </div>
        </div>
      </section>

      <GoogleReviewsSection />

      <HomeServiceExplorer />

      <HomeBranchFinder />

      <section className="bg-white py-16 md:py-20">
        <div className="container">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
                Gold guide
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-950 md:text-4xl">
                Latest Insights
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 sm:text-base">
                Clear, practical guidance about gold rates, valuation, and selling safely.
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-2 text-sm font-bold text-[#9f0d14]"
              href="/blogs"
            >
              View all articles <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-9">
            <BlogInsights posts={insights} />
          </div>
        </div>
      </section>

      <FAQSectionsForPath
        path="/"
        fallback={
          <section className="border-t border-neutral-100 bg-[#fffaf5] py-16">
            <div className="container">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b71920]">
                Questions answered
              </p>
              <h2 className="mt-2 text-3xl font-bold">Frequently Asked Questions</h2>
              <div className="mt-7 grid gap-3 md:grid-cols-2">
                {faqs.map(([question, answer], index) => (
                  <ScrollReveal
                    as="details"
                    className="group rounded-xl bg-white px-5 py-4"
                    delay={index * 70}
                    key={question}
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                      {question}
                      <span className="text-lg text-[#b71920] group-open:rotate-45">+</span>
                    </summary>
                    <p className="mt-3 text-sm leading-6 text-neutral-500">{answer}</p>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>
        }
      />
    </main>
  )
}

const fallbackMetadata: Metadata = {
  title: 'Attica Gold Company | Trusted Gold Buyers',
  description:
    'Sell gold safely with transparent evaluation, competitive live rates and instant payment at Attica Gold Company.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/', fallbackMetadata)
}
