import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

import { HomeGoldRate } from '@/components/HomeGoldRate'
import { FAQSectionsForPath } from '@/blocks/FAQ/Component'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'

const guideSections = [
  'Understanding Gold Purity Levels In India',
  'Advantages Of Buying Or Investing In Gold In India',
  'Gold Demand In India During Festivals And Weddings',
  'Factors Affecting Gold Rate In India',
  'Impact Of Gold Rate Today On Gold Loans In India',
  'Historical Gold Rate Trends In India',
  "Why Does The Gold Rate In India Today Differ From Yesterday's Gold Rates",
  'Gold Rate Trends In India (10-Year Analysis)',
  'Gold Investment Options In India',
  'Future Gold Rate Predictions',
  'Benefits Of Monitoring Gold Rate Today Regularly',
  'GST And Taxes Impact On Gold Rate Today In India',
  'How To Check The Gold Rate Today In India',
  'Important Things To Consider Before Buying Gold In India',
  'Role Of Global Markets In Gold Price Today',
]

const guideContent =
  'Gold prices move with global market trends, currency changes, import duties, demand, and purity. Checking the live gold rate before buying or selling helps you compare offers and make a better decision.'

const faqs = [
  'Why Does The Gold Rate Today Change Frequently During The Day?',
  'How Is The Gold Rate Today Calculated In India?',
  'Why Do Gold Prices Vary Between Different Cities In India?',
  'What Factors Influence The Gold Rate Today Globally?',
  'Why Is Gold Considered A Safe Investment Asset?',
  'How Does Inflation Affect The Gold Price Today?',
  'What Is The Difference Between 22 Karat And 24 Karat Gold Price Today?',
  'How Does Currency Exchange Affect Gold Prices In India?',
  'Why Do Investors Track Gold Prices Regularly?',
  'How Does Seasonal Demand Affect The Gold Price Today In India?',
]

const metadata: Metadata = {
  title: 'Online Gold Rate Today in India | Attica Gold Company',
  description:
    'Check online gold rate today in India. View live 22K gold rate per gram and contact Attica Gold Company for transparent gold valuation.',
}

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/online-gold-rate', metadata)
}

export default async function OnlineGoldRatePage() {
  return (
    <main className="bg-white text-[#141414]">
      <StaticSeoScripts path="/online-gold-rate" />

      <section className="relative overflow-hidden bg-[#d60000] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-15 [background-image:radial-gradient(circle_at_82%_45%,#ffcf40_0,transparent_34%),radial-gradient(circle_at_16%_30%,#7b0000_0,transparent_42%)]"
        />
        <div className="container relative grid min-h-[390px] items-center gap-8 py-12 md:grid-cols-[1.08fr_.92fr] md:py-16">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold text-[#ffd400]">
              <Link className="underline-offset-4 hover:underline" href="/">
                Home
              </Link>{' '}
              &gt; Online Gold Rate Today
            </div>
            <h1 className="mt-7 text-4xl font-extrabold tracking-tight sm:text-5xl">
              Online Gold Rate Today In India
            </h1>
            <p className="mt-5 max-w-xl text-sm leading-7 text-red-50">
              Tracking the gold rate today in India helps buyers, investors, and sellers understand
              the current value of gold in the market. Check the live rate before purchasing
              jewellery, investing in gold, or selling unused ornaments.
            </p>
          </div>

          <div className="relative hidden min-h-[330px] md:block">
            <Image
              alt="Attica Gold Company model pointing to live gold rate"
              className="absolute bottom-[-64px] right-0 h-[410px] w-auto object-contain"
              height={700}
              priority
              src="/model.webp"
              width={470}
            />
          </div>
        </div>
      </section>

      <div id="today-gold-rate">
        <HomeGoldRate />
      </div>

      <section className="container max-w-5xl py-10">
        <div className="grid gap-5">
          {guideSections.map((title) => (
            <details className="group rounded bg-[#ffcc00] text-left" key={title}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg font-extrabold text-black">
                <span>{title}</span>
                <span className="text-xl leading-none group-open:rotate-45">+</span>
              </summary>
              <div className="border-t border-black/10 bg-[#fff6cc] px-5 py-4 text-sm leading-7 text-neutral-800">
                {guideContent}
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#b90000]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_18%_42%,rgba(255,204,0,.28),transparent_28%),linear-gradient(120deg,#8f080e_0%,#d60000_52%,#f2b600_100%)]"
        />
        <div className="container relative grid min-h-[360px] items-center gap-10 py-14 md:grid-cols-[1fr_auto_320px]">
          <div>
            <h2 className="max-w-md text-4xl font-extrabold tracking-tight text-white">
              Sell Gold At Today&apos;s Live Rate
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-7 text-red-50">
              Share your details and our team will help you with transparent gold valuation.
            </p>
            <a
              className="mt-7 inline-flex h-10 w-40 items-center justify-center rounded bg-[#ffcc00] text-xs font-extrabold text-black transition hover:bg-[#f2bb00]"
              href="#sell-gold-form"
            >
              Sell Gold
            </a>
          </div>

          <Image
            alt=""
            aria-hidden="true"
            className="hidden h-[300px] w-auto self-end opacity-90 md:block"
            height={768}
            src="/images/best-place-to-sell-gold.webp"
            width={650}
          />

          <div className="rounded-md border border-[#ffcc00] bg-white p-4 shadow-[0_18px_48px_rgba(61,0,0,.28)]">
            <ValuationLeadForm
              buttonLabel="Submit"
              fieldsId="sell-gold-form"
              formName="Online Gold Rate"
              redirectTo="/online-gold-rate#sell-gold-form"
              variant="compact"
            />
          </div>
        </div>
      </section>

      <FAQSectionsForPath
        path="/online-gold-rate"
        fallback={
          <section className="container max-w-5xl pb-20">
            <h2 className="text-center text-3xl font-extrabold">
              FAQs About Gold Rate Today In India
            </h2>
            <div className="mt-7 grid gap-3">
              {faqs.map((question) => (
                <details
                  className="group rounded border border-neutral-200 bg-white text-left"
                  key={question}
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-sm font-bold text-[#273044]">
                    <span>{question}</span>
                    <span className="text-lg leading-none group-open:rotate-45">+</span>
                  </summary>
                  <div className="border-t border-neutral-100 px-4 py-3 text-sm leading-6 text-neutral-600">
                    Gold rates can change due to market demand, currency movement, taxes, and global
                    commodity prices. Check this page regularly for the current Attica rate.
                  </div>
                </details>
              ))}
            </div>
          </section>
        }
      />
    </main>
  )
}
