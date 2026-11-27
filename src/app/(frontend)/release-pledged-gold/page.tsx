import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { getUserFormProfile } from '@/lib/userFormProfile'

const fallbackMetadata: Metadata = {
  title: 'Release Pledged Gold | Attica Gold Company',
  description:
    'Release pledged gold with Attica Gold Company. Share your name, contact number, gold weight, state, and city for assistance.',
}

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/release-pledged-gold', fallbackMetadata)
}

export default async function ReleasePledgedGoldPage() {
  const userProfile = await getUserFormProfile()

  return (
    <main className="bg-white text-[#181818]">
      <StaticSeoScripts path="/release-pledged-gold" />

      <section className="relative overflow-hidden bg-[#b40000] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_15%_24%,rgba(255,204,0,.28),transparent_30%),linear-gradient(135deg,#8f0000_0%,#d10000_58%,#f6bd16_100%)]"
        />
        <Image
          alt="Attica Gold Company specialist helping customers release pledged gold"
          className="pointer-events-none absolute bottom-0 left-[52%] hidden h-[460px] w-auto -translate-x-1/2 xl:block"
          height={768}
          priority
          src="/images/best-place-to-sell-gold.webp"
          width={650}
        />
        <div className="container relative grid min-h-[560px] items-center gap-10 py-14 lg:grid-cols-[1fr_380px]">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#ffdb4d]">
              Attica Gold Company
            </p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-6xl">
              Release Pledged Gold
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-red-50 md:text-base">
              Enter your basic details and our team will help you with pledged gold release
              support, valuation, and branch assistance.
            </p>
            <Link
              className="mt-8 inline-flex h-11 items-center justify-center rounded bg-[#ffcc00] px-6 text-sm font-extrabold text-black transition hover:bg-[#f1bd00]"
              href="/contact-us"
            >
              Contact Us
            </Link>
          </div>

          <section
            className="rounded-md border border-[#ffcc00] bg-white p-5 text-[#172033] shadow-[0_24px_60px_rgba(48,0,0,.3)]"
            id="release-pledged-gold-form"
          >
            <h2 className="text-center text-2xl font-extrabold">Release Pledged Gold</h2>
            <p className="mt-2 text-center text-xs font-semibold leading-5 text-neutral-600">
              Fill in your name, contact number, gold weight, state, and city.
            </p>
            <div className="mt-5">
              <ValuationLeadForm
                buttonLabel="Submit"
                fieldsId="release-pledged-gold-fields"
                formName="Release Pledged Gold Page"
                goldType="Release Gold"
                redirectTo="/release-pledged-gold#release-pledged-gold-form"
                showCity
                userProfile={userProfile}
                variant="light"
              />
            </div>
          </section>
        </div>
      </section>
    </main>
  )
}
