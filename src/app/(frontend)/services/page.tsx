import type { Metadata } from 'next'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { getUserFormProfile } from '@/lib/userFormProfile'

import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Landmark,
  MapPin,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

const services = [
  {
    href: '/services/sell-gold-for-cash',
    title: 'Sell Gold For Cash',
    text: 'Convert your unused gold jewellery, coins, or ornaments into instant funds through transparent purity testing, certified weight measurement, and real-time gold rate valuation ensuring fair pricing and immediate payment without delays.',
  },
  {
    href: '/services/release-pledged-gold',
    title: 'Release Pledged Gold',
    text: 'We assist customers in releasing pledged gold from banks or financial institutions by helping settle outstanding loan amounts and guiding them through the process so they can reclaim their jewellery and access its financial value.',
  },
  {
    href: '/services/gold-buying',
    title: 'Gold Buying',
    text: 'Our gold buying service provides accurate evaluation of jewellery, coins, and bars using modern purity testing technology and real-time market pricing ensuring customers receive competitive payouts and a transparent selling experience.',
  },
  {
    href: '/services/exchange-gold-for-cash',
    title: 'Exchange Gold For Cash',
    text: 'Bring your old, unused gold jewellery and exchange it for immediate cash through professional purity testing, transparent valuation, and quick payment options designed to provide convenient financial support.',
  },
]

const reasons = [
  {
    icon: Banknote,
    title: 'Live Gold Market Rates',
    text: 'All valuations follow real-time gold prices ensuring customers receive competitive payouts aligned with current market conditions across India.',
  },
  {
    icon: Scale,
    title: 'German XRF Purity Testing',
    text: 'Advanced XRF machines measure gold purity accurately without melting jewellery, ensuring precise evaluation while preserving the original form of valuable items.',
  },
  {
    icon: ShieldCheck,
    title: 'Instant Cash Or Digital Payments',
    text: 'Customers receive immediate payment through cash, bank transfer, or digital methods once the gold valuation is accepted.',
  },
  {
    icon: CheckCircle2,
    title: 'Transparent Evaluation Process',
    text: 'Every stage including purity testing, weight measurement, and price calculation is conducted openly so customers understand how their gold value is determined.',
  },
  {
    icon: Landmark,
    title: 'Safe And Secure Transactions',
    text: 'Professional branches maintain CCTV surveillance, trained staff, and secure environments ensuring customer safety during high-value gold selling transactions.',
  },
  {
    icon: Users,
    title: 'Trusted By Thousands Of Customers',
    text: 'With years of experience and strong customer satisfaction, our services have earned trust from individuals seeking reliable gold selling solutions.',
  },
]

const processSteps: Array<[string, string]> = [
  [
    'Bring Your Gold And Valid ID',
    'Visit the nearest branch with your gold jewellery, coins, or ornaments along with a valid government identity card so our team can begin the evaluation process smoothly.',
  ],
  [
    'Gold Purity Testing',
    'Our specialists test your gold using advanced XRF technology that accurately measures purity without melting or damaging the jewellery, ensuring reliable and transparent results.',
  ],
  [
    'Weight And Market Price Evaluation',
    'Your gold is weighed using certified digital scales and valued according to real-time gold market rates to ensure fair and competitive pricing.',
  ],
  [
    'Accept Offer And Get Paid Instantly',
    'Once you approve the final valuation, you receive immediate payment through cash, bank transfer, or digital methods without delays.',
  ],
]

export const dynamic = 'force-dynamic'

export default async function ServicesPage() {
  const userProfile = await getUserFormProfile()

  return (
    <main className="bg-white text-[#27211f]">
      <StaticSeoScripts path="/services" />
      <section className="overflow-hidden bg-[#fff8ef]">
        <div className="container grid items-center gap-8 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-14">
          <div className="pb-10 lg:pb-14">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
              Our services
            </p>
            <h1 className="mt-3 max-w-2xl text-4xl font-bold leading-[1.05] tracking-[-0.035em] text-neutral-950 md:text-6xl">
              Sell gold for cash or <span className="text-[#a80e15]">release pledged gold.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-neutral-600 md:text-base">
              At Attica Gold Company, we provide reliable gold services designed to help customers
              unlock the financial value of their gold assets. Our transparent procedures, accurate
              purity testing, and real-time gold pricing ensure every customer receives fair value
              and instant payment.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                className="inline-flex h-11 items-center gap-2 rounded-md bg-[#a80e15] px-6 text-sm font-bold text-white"
                href="/online-gold-rate"
              >
                Check Live Gold Rate <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                className="inline-flex h-11 items-center gap-2 rounded-md bg-white px-6 text-sm font-bold text-[#8f0d13]"
                href="/branches"
              >
                Find Nearest Branch <MapPin className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="relative min-h-[390px] self-end overflow-hidden bg-[#e5ad42] sm:min-h-[480px] lg:min-h-[560px]">
            <div className="absolute inset-x-0 top-0 h-20 bg-[#9f0d14] sm:h-24" />
            <Image
              alt="Attica Gold Company specialist ready to assist with gold services"
              className="object-contain object-bottom"
              fill
              priority
              sizes="(min-width: 1024px) 45vw, 100vw"
              src="/images/best-place-to-sell-gold.webp"
            />
            <div className="absolute bottom-5 left-5 bg-white px-5 py-3 text-[#8f0d13] sm:bottom-7 sm:left-7">
              <strong className="block text-xl">200+ branches</strong>
              <span className="text-xs text-neutral-500">Find nearest branch</span>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 md:py-20">
        <div className="container">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              Our services
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
              Gold services by Attica Gold Company
            </h2>
          </div>
          <div className="mt-9 grid gap-3 md:grid-cols-2">
            {services.map((service, index) => {
              const dark = index === 1 || index === 3
              return (
                <article
                  className={
                    dark
                      ? 'bg-[#951018] p-6 text-white sm:p-8'
                      : index === 0
                        ? 'bg-[#e5ad42] p-6 text-[#351707] sm:p-8'
                        : 'bg-[#fff3e4] p-6 text-neutral-950 sm:p-8'
                  }
                  key={service.title}
                >
                  <span
                    className={
                      dark ? 'text-xs font-bold text-[#ffd675]' : 'text-xs font-bold text-[#a80e15]'
                    }
                  >
                    0{index + 1}
                  </span>
                  <h3 className="mt-4 text-2xl font-bold">{service.title}</h3>
                  <p
                    className={
                      dark
                        ? 'mt-3 text-sm leading-7 text-red-100'
                        : 'mt-3 text-sm leading-7 text-[#63442e]'
                    }
                  >
                    {service.text}
                  </p>
                  <Link
                    className={
                      dark
                        ? 'mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-white px-5 text-sm font-bold text-[#8f0d13]'
                        : 'mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-[#a80e15] px-5 text-sm font-bold text-white'
                    }
                    href={service.href}
                  >
                    Explore <ArrowRight className="h-4 w-4" />
                  </Link>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#8f0d13] py-14 text-white md:py-20">
        <div className="container grid gap-10 lg:grid-cols-[0.42fr_0.58fr] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd675]">
              Why choose Attica
            </p>
            <h2 className="mt-3 text-3xl font-bold leading-tight text-white md:text-4xl">
              Why choose Attica to sell your gold or release pledged gold?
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
        <div className="container grid items-stretch gap-9 lg:grid-cols-[0.4fr_0.6fr] lg:gap-14">
          <div className="relative min-h-[420px] overflow-hidden bg-[#e5ad42] lg:min-h-[610px]">
            <Image
              alt="Attica Gold Company customer presenting gold jewellery for valuation"
              className="object-contain object-bottom"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              src="/images/Radhika.webp"
            />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              Our process
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
              Our process
            </h2>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-neutral-600">
              Our trained professionals guide you through each step to ensure accurate testing, fair
              pricing, and immediate payment.
            </p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {processSteps.map(([title, text], index) => (
                <article className="bg-white p-5" key={title}>
                  <span className="text-xs font-bold text-[#a80e15]">0{index + 1}</span>
                  <h3 className="mt-3 font-bold text-neutral-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 md:py-16">
        <div className="container grid items-center gap-7 bg-[#e5ad42] px-6 py-9 sm:px-9 lg:grid-cols-[1fr_auto] lg:px-12">
          <div className="flex gap-5">
            <MapPin className="mt-1 h-8 w-8 shrink-0 text-[#8f0d13]" />
            <div>
              <h2 className="text-2xl font-bold text-[#351707] md:text-3xl">
                Find our gold buying branches across India
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-[#63442e]">
                Our services are available through multiple branches across India, making it
                convenient for customers to access trusted gold buyers nearby.
              </p>
            </div>
          </div>
          <Link
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#8f0d13] px-6 text-sm font-bold text-white"
            href="/branches"
          >
            Find Nearest Branch <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="bg-[#f3f1ed] py-14 md:py-20">
        <div className="container grid items-center gap-9 lg:grid-cols-[1fr_380px] lg:gap-16">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              Contact our experts
            </p>
            <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950 md:text-4xl">
              Contact our experts to sell gold safely
            </h2>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-neutral-600 md:text-base">
              If you want to sell gold for cash or release pledged gold quickly, our team is ready
              to assist you. Visit the nearest branch or contact our support team to learn more
              about our services and evaluation process.
            </p>
          </div>
          <div className="bg-white p-6" id="services-contact">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#bd7b20]">
              Request a callback
            </p>
            <h3 className="mb-2 text-2xl font-bold text-neutral-950">Talk to our team</h3>
            <ValuationLeadForm
              formName="Service Page"
              redirectTo="/services#services-contact"
              userProfile={userProfile}
              variant="light"
            />
          </div>
        </div>
      </section>
    </main>
  )
}

const fallbackMetadata: Metadata = {
  title: 'Gold Services By Attica Gold Company',
  description:
    'Explore Attica Gold Company services for selling gold for cash, releasing pledged gold, gold buying, exchange gold for cash, branch support, and secure gold evaluation.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/services', fallbackMetadata)
}
