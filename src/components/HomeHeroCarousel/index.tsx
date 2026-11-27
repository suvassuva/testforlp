'use client'

import { ArrowRight, ChevronLeft, ChevronRight, MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import type { UserFormProfile } from '@/lib/userFormProfile'
import { AISENSY_WHATSAPP_URL } from '@/lib/whatsapp'

const modelPhotos = [
  {
    image: '/images/best-place-to-sell-gold.webp',
    imageAlt: 'Attica Gold Company gold valuation specialist',
  },
  {
    image: '/images/Radhika.webp',
    imageAlt: 'Attica Gold Company customer holding gold jewellery',
  },
]

const trustPoints = [
  { title: '100% Transparent', text: 'No hidden charges' },
  { title: 'Highest Gold Rate', text: 'Guaranteed' },
  { title: 'Instant Payment', text: 'Cash or bank transfer' },
]

export type HomeHeroSearchParams = {
  adgroupid?: string
  contact?: string
  gclid?: string
  keyword?: string
  utm_campaign?: string
  utm_source?: string
  utm_term?: string
}

export function HomeHeroHeading() {
  return (
    <h1 className="font-[family-name:var(--font-merriweather)] text-[2rem] font-bold leading-[1.08] tracking-[-0.025em] text-white md:text-5xl lg:text-[3.35rem]">
      <span className="block whitespace-nowrap md:whitespace-normal">
        India&apos;s Most Trusted
      </span>
      <span className="block whitespace-nowrap md:whitespace-normal">
        <span className="text-[#ffd17b]">Gold Buying</span>{' '}
        <span className="md:block">Company</span>
      </span>
    </h1>
  )
}

export function HomeHeroCarousel({
  userProfile,
}: {
  searchParams?: HomeHeroSearchParams
  userProfile?: UserFormProfile | null
}) {
  const [activePhoto, setActivePhoto] = useState(0)

  function changePhoto(direction: -1 | 1) {
    setActivePhoto((current) => (current + direction + modelPhotos.length) % modelPhotos.length)
  }

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActivePhoto((current) => (current + 1) % modelPhotos.length)
    }, 6500)

    return () => window.clearInterval(interval)
  }, [])

  return (
    <section
      aria-label="Attica gold valuation"
      className="relative isolate z-0 overflow-x-clip bg-[#b71920] text-white md:h-[799px]"
    >
      <div className="absolute left-1/2 top-[46%] hidden h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d99d35]/35 lg:block" />
      <div className="absolute left-1/2 top-[46%] hidden h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d99d35]/25 lg:block" />

      <div className="container relative z-10 grid gap-3 pb-0 pt-24 md:h-[799px] md:gap-8 md:pb-14 md:pt-36 lg:grid-cols-[minmax(0,430px)_minmax(300px,1fr)_360px] lg:items-start lg:gap-5 lg:pb-14 lg:pt-36">
        <div className="relative z-20 max-w-[430px] text-center md:text-left lg:pt-14">
          <p className="mb-2 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.18em] text-[#ffd17b] md:mb-3 md:text-sm md:tracking-[0.2em]">
            Trusted across India
          </p>
          <HomeHeroHeading />
          <p className="mt-3 whitespace-nowrap text-[10px] leading-4 text-red-100 md:hidden">
            Transparent evaluation, live rates and instant payment.
          </p>
          <p className="mt-6 hidden max-w-md text-base leading-6 text-red-100 md:block">
            Get the highest value for your gold with transparent evaluation, live rates, and instant
            payment.
          </p>

          <div className="hidden md:block">
            <HeroTrustContent />
          </div>
        </div>

        <div className="relative order-4 h-[235px] self-end origin-bottom md:order-3 md:h-[629px] md:translate-x-[-36px] md:translate-y-[26px] md:scale-100 lg:order-none">
          {modelPhotos.map((photo, index) => {
            const active = activePhoto === index
            return (
              <Image
                alt={photo.imageAlt}
                aria-hidden={!active}
                className={`origin-bottom -translate-x-2 translate-y-0 object-contain object-bottom transition-[opacity,transform,filter] duration-1000 ease-out md:translate-x-0 md:translate-y-0 ${
                  active
                    ? 'scale-[1.18] opacity-100 blur-0 md:scale-100'
                    : 'scale-[1.1] opacity-0 blur-sm md:scale-[0.94]'
                }`}
                fill
                key={photo.image}
                // Both photos are stacked in the same fill container and
                // either can be the one visible on first paint (the active
                // index is client-state, not guaranteed to be 0 on load), so
                // both must be eager/high-priority to avoid Next's LCP
                // warning firing on whichever one happens to be showing.
                priority
                // The container spans the full column width, but object-contain
                // scales the portrait photo to the 235px mobile height cap, so
                // the rendered image is ~204px wide, not the viewport width.
                sizes="(min-width: 1024px) 430px, 204px"
                src={photo.image}
              />
            )
          })}
        </div>

        <div className="relative z-30 order-2 lg:order-none lg:mt-4">
          <div
            className="scroll-mt-24 rounded-xl bg-white p-4 text-left text-neutral-900 md:p-5 lg:p-6"
            id="home-valuation-form"
          >
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#b71920]">
              Free gold valuation
            </p>
            <h2 className="mt-1 text-xl font-bold text-neutral-950">Know your gold&apos;s value</h2>
            <p className="mt-1 text-xs leading-5 text-neutral-500">
              Share a few details and our team will help you with the next step.
            </p>

            <ValuationLeadForm
              buttonLabel="Get Free Valuation"
              formName="Home Page"
              redirectTo="/#home-valuation-form"
              userProfile={userProfile}
              variant="hero"
            />
            <p className="mt-2 text-center text-[10px] leading-4 text-neutral-400 md:mt-3 md:text-[11px]">
              No obligation. Your details stay private.
            </p>
          </div>

          <div className="mt-3 flex justify-center">
            <a
              className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#176b37] shadow-md transition hover:-translate-y-0.5 hover:bg-[#f2fff7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              href={AISENSY_WHATSAPP_URL}
              rel="noreferrer"
              target="_blank"
            >
              <WhatsAppIcon />
              <span>Check Your Gold Value</span>
            </a>
          </div>
        </div>

        <div className="order-3 md:hidden">
          <HeroTrustContent mobile />
        </div>
      </div>

      <button
        aria-label="Show previous model photo"
        className="absolute bottom-28 left-1 z-40 flex h-14 w-14 items-center justify-center text-white transition hover:-translate-x-0.5 md:bottom-auto md:top-1/2 md:-translate-y-1/2"
        onClick={() => changePhoto(-1)}
        type="button"
      >
        <ChevronLeft className="h-11 w-11" strokeWidth={3} />
      </button>
      <button
        aria-label="Show next model photo"
        className="absolute bottom-28 right-1 z-40 flex h-14 w-14 items-center justify-center text-white transition hover:translate-x-0.5 md:bottom-auto md:top-1/2 md:-translate-y-1/2"
        onClick={() => changePhoto(1)}
        type="button"
      >
        <ChevronRight className="h-11 w-11" strokeWidth={3} />
      </button>
    </section>
  )
}

function HeroTrustContent({ mobile = false }: { mobile?: boolean }) {
  return (
    <>
      <Link
        className={`items-center gap-2 text-sm font-bold text-[#ffd17b] transition hover:text-white ${
          mobile ? 'mt-3' : 'mt-5'
        } ${mobile ? 'flex justify-center' : 'inline-flex'}`}
        href="/branches"
        prefetch={false}
      >
        <MapPin className="h-5 w-5" /> Explore our 200+ branches
        <ArrowRight className="h-4 w-4" />
      </Link>

      <div
        className={`grid gap-2 md:mt-5 lg:w-[500px] ${mobile ? 'mt-3' : 'mt-5'} ${
          mobile ? 'grid-cols-3' : 'sm:grid-cols-3'
        }`}
      >
        {trustPoints.map(({ text, title }) => (
          <div className={mobile ? 'text-center' : 'text-left'} key={title}>
            <strong className="block text-xs font-bold leading-[1.15] text-white sm:text-sm">
              {title}
            </strong>
            <span className="mt-0.5 block text-[10px] font-normal leading-[1.15] text-white/85 sm:text-xs">
              {text}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-[#25d366]" viewBox="0 0 24 24">
      <path
        d="M12 2a9.8 9.8 0 0 0-8.5 14.7L2.3 22l5.4-1.2A9.8 9.8 0 1 0 12 2m0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3.2.7.7-3.1-.2-.3A8 8 0 1 1 12 20m4.4-6c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.8 1-.3.2-.5.1a6.4 6.4 0 0 1-1.9-1.2 7.1 7.1 0 0 1-1.3-1.6c-.1-.2 0-.4.1-.5l.4-.5.2-.4a.5.5 0 0 0 0-.5c-.1-.1-.5-1.3-.7-1.8s-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.6 2.6 0 0 0-.8 1.9 4.5 4.5 0 0 0 .9 2.4 10.1 10.1 0 0 0 3.9 3.5 13 13 0 0 0 1.3.5 3.1 3.1 0 0 0 1.4.1 2.3 2.3 0 0 0 1.5-1.1 1.9 1.9 0 0 0 .1-1.1c-.1-.1-.2-.1-.4-.2"
        fill="currentColor"
      />
    </svg>
  )
}
