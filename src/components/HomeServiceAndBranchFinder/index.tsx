'use client'

import {
  ArrowRight,
  BadgeIndianRupee,
  Check,
  Clock3,
  Landmark,
  LocateFixed,
  MapPin,
  Search,
  ShieldCheck,
  Store,
  UsersRound,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { FormEvent, useEffect, useState } from 'react'

const services = [
  {
    icon: BadgeIndianRupee,
    eyebrow: 'Get instant value',
    title: 'Sell Gold for Cash',
    description:
      'Turn your gold into immediate funds with live-rate pricing and a valuation explained in front of you.',
    benefits: ['Live market-based pricing', 'Instant payment', 'Purity testing in front of you'],
    cta: 'Check Your Gold Value',
    href: '/sell-gold',
  },
  {
    icon: Landmark,
    eyebrow: 'Get expert assistance',
    title: 'Release Your Pledged Gold',
    description:
      'Get professional support to release gold pledged with a bank or finance company through a clear, secure process.',
    benefits: [
      'Clear process guidance',
      'Secure documentation',
      'Private and respectful assistance',
    ],
    cta: 'Request Assistance',
    href: '/release-pledged-gold',
  },
]

const popularCities = [
  {
    name: 'Bengaluru',
    image: '/bangalore.png',
    imageAlt: 'Bengaluru city icon for Attica Gold Company branch locations',
    tone: 'red',
  },
  {
    name: 'Chennai',
    image: '/chennai.png',
    imageAlt: 'Chennai city icon for Attica Gold Company branch locations',
    tone: 'gold',
  },
  {
    name: 'Hyderabad',
    image: '/hyderabad.png',
    imageAlt: 'Hyderabad city icon for Attica Gold Company branch locations',
    tone: 'red',
  },
  {
    name: 'Amaravati',
    image: '/amaravathi.png',
    imageAlt: 'Amaravati city icon for Attica Gold Company branch locations',
    tone: 'gold',
  },
  {
    name: 'Puducherry',
    image: '/pondicherry.png',
    imageAlt: 'Puducherry city icon for Attica Gold Company branch locations',
    tone: 'red',
  },
] as const

const branchHighlights = [
  { icon: Store, title: '200+ Branches', text: 'Across South India' },
  { icon: ShieldCheck, title: 'Trusted & Secure', text: 'Transparent process' },
  { icon: Clock3, title: 'Open 7 Days', text: '9:00 AM – 6:00 PM' },
  { icon: UsersRound, title: '1 Crore+ Customers', text: 'Trust Attica Gold Company' },
]

export function HomeServiceExplorer() {
  useEffect(() => {
    if (window.location.hash !== '#our-services') return
    document.getElementById('our-services')?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  return (
    <section className="scroll-mt-24 bg-[#fffaf5] py-14 md:py-20" id="our-services">
      <div className="container">
        <SectionIntro
          eyebrow="Our services"
          text="Choose the support you need. We will explain every step before you make a decision."
          title="How Can We Help You Today?"
        />

        <div className="mt-10 grid overflow-hidden rounded-xl lg:grid-cols-2">
          {services.map(
            ({ benefits, cta, description, eyebrow, href, icon: Icon, title }, index) => (
              <article
                className={`group flex min-h-[420px] flex-col px-7 py-9 sm:px-10 sm:py-11 lg:px-12 lg:py-12 ${
                  index === 0 ? 'bg-[#e5ad42] text-[#3b190a]' : 'bg-[#9f0d14] text-white'
                }`}
                key={title}
              >
                <div
                  className={`flex h-14 w-14 items-center justify-center ${
                    index === 0 ? 'bg-[#fff6df] text-[#9f0d14]' : 'bg-[#f3c65f] text-[#8a0a10]'
                  }`}
                >
                  <Icon className="h-7 w-7" strokeWidth={1.7} />
                </div>

                <p
                  className={`mt-7 text-xs font-bold uppercase tracking-[0.2em] ${
                    index === 0 ? 'text-[#761016]' : 'text-[#ffd675]'
                  }`}
                >
                  {eyebrow}
                </p>
                <h3 className="mt-2 text-3xl font-bold leading-[1.08] tracking-[-0.025em] sm:text-4xl">
                  {title}
                </h3>

                <p
                  className={`mt-5 max-w-[590px] text-base leading-7 ${
                    index === 0 ? 'text-[#4d2a18]' : 'text-[#ffe9e6]'
                  }`}
                >
                  {description}
                </p>

                <div className="mt-7 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {benefits.map((benefit) => (
                    <div className="flex items-center gap-2.5 text-sm font-medium" key={benefit}>
                      <Check
                        className={`h-4 w-4 shrink-0 ${
                          index === 0 ? 'text-[#8f0d13]' : 'text-[#ffd675]'
                        }`}
                        strokeWidth={2.5}
                      />
                      {benefit}
                    </div>
                  ))}
                </div>

                <div className="mt-auto pt-9">
                  <Link
                    className="inline-flex min-h-12 w-full items-center justify-between bg-white px-5 text-sm font-bold text-[#7f0910] transition hover:bg-[#fff5e6] sm:w-64"
                    href={href}
                  >
                    {cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </Link>
                </div>
              </article>
            ),
          )}
        </div>
      </div>
    </section>
  )
}

export function HomeBranchFinder() {
  const [searchValue, setSearchValue] = useState('')
  const [locationStatus, setLocationStatus] = useState('')

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const city = searchValue.trim()
    window.location.assign(city ? `/branches?search=${encodeURIComponent(city)}` : '/branches')
  }

  function useLocation() {
    if (!navigator.geolocation) {
      setLocationStatus('Location is not supported by this browser.')
      return
    }

    setLocationStatus('Finding your location…')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const query = encodeURIComponent(
          `Attica Gold Company near ${coords.latitude},${coords.longitude}`,
        )
        window.location.assign(`https://www.google.com/maps/search/?api=1&query=${query}`)
      },
      () => setLocationStatus('Location access was unavailable. Search by city instead.'),
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  return (
    <section className="bg-[#fdfcfb] py-14 md:py-20">
      <div className="container">
        <div className="mx-auto max-w-3xl text-center">
          <div className="flex items-center justify-center gap-4 text-xs font-bold uppercase tracking-[0.16em] text-[#b71920] sm:text-sm">
            <span className="h-px w-12 bg-[#b71920]" />
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4" /> Find a branch
            </span>
            <span className="h-px w-12 bg-[#b71920]" />
          </div>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl lg:text-5xl">
            Find Your <span className="text-[#b71920]">Nearest Branch</span>
          </h2>
          <p className="mt-3 text-sm leading-6 text-neutral-600 sm:text-base">
            Select a city or use your location to find an Attica branch near you.
          </p>
        </div>

        <div className="mt-8 rounded-xl bg-white p-4 sm:p-6 lg:p-8">
          <form
            className="grid items-center gap-5 lg:grid-cols-[1fr_auto_255px]"
            onSubmit={submitSearch}
          >
            <div>
              <label className="flex h-14 overflow-hidden rounded-md border border-neutral-300 bg-white transition focus-within:border-[#b71920] focus-within:ring-2 focus-within:ring-[#b71920]/10 sm:h-16">
                <span className="flex items-center pl-4 sm:pl-5">
                  <Search className="h-6 w-6 shrink-0 text-[#b71920]" />
                </span>
                <span className="sr-only">Search city or area</span>
                <input
                  className="min-w-0 flex-1 bg-transparent px-4 text-sm outline-none placeholder:text-neutral-400 sm:text-base"
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder="Search city, area, or pincode for your nearest branch"
                  type="search"
                  value={searchValue}
                />
                <button
                  className="inline-flex items-center gap-2 bg-[#bd1119] px-5 text-sm font-bold text-white transition hover:bg-[#981016] sm:px-8 sm:text-base"
                  type="submit"
                >
                  Search <ArrowRight className="hidden h-5 w-5 sm:block" />
                </button>
              </label>
            </div>

            <div className="flex items-center gap-4 text-sm font-medium text-neutral-500 lg:flex-col lg:gap-2">
              <span className="h-px flex-1 bg-neutral-200 lg:h-7 lg:w-px lg:flex-none" />
              OR
              <span className="h-px flex-1 bg-neutral-200 lg:h-7 lg:w-px lg:flex-none" />
            </div>

            <button
              className="inline-flex h-14 items-center justify-center gap-3 rounded-md border border-[#d65257] bg-white px-6 text-sm font-bold text-[#b71920] transition hover:bg-[#fff7f7] sm:h-16 sm:text-base"
              onClick={useLocation}
              type="button"
            >
              <LocateFixed className="h-6 w-6" /> Use My Location
            </button>
          </form>
          <p aria-live="polite" className="mt-2 min-h-5 text-xs text-neutral-500">
            {locationStatus}
          </p>

          <div className="mt-5 pt-5 sm:mt-6 sm:pt-6">
            <div className="flex items-center justify-between gap-4 px-1">
              <h3 className="text-lg font-bold text-neutral-950 sm:text-xl">Popular Cities</h3>
              <Link
                className="inline-flex items-center gap-2 text-xs font-bold text-[#b71920] sm:text-sm"
                href="/branches"
              >
                View all branches
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-red-100">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {popularCities.map(({ image, imageAlt, name, tone }) => {
                const isGold = tone === 'gold'

                return (
                  <Link
                    className="group relative flex min-h-44 flex-col items-center overflow-hidden rounded-xl bg-[#fdf9f6] px-3 py-4 text-center transition hover:-translate-y-1 hover:bg-[#fbf3ed] sm:min-h-60 sm:px-4 sm:py-6"
                    href={`/branches/${encodeURIComponent(name)}`}
                    key={name}
                  >
                    <span
                      className={`relative h-14 w-14 overflow-hidden rounded-full border-2 sm:h-20 sm:w-20 ${
                        isGold ? 'border-[#f1d59d] bg-[#fff8e9]' : 'border-[#f2cfd1] bg-[#fff1f2]'
                      }`}
                    >
                      <Image
                        alt={imageAlt}
                        className="object-cover transition duration-300 group-hover:scale-105"
                        fill
                        sizes="80px"
                        src={image}
                      />
                    </span>
                    <strong className="mt-3 block text-sm text-neutral-950 sm:mt-4 sm:text-lg">
                      {name}
                    </strong>
                    <span className="mt-1 text-[11px] text-neutral-500 sm:text-sm">
                      Explore branches
                    </span>
                    <span
                      className={`mt-3 flex h-8 w-8 items-center justify-center rounded-md transition group-hover:translate-x-1 sm:mt-4 sm:h-10 sm:w-10 ${
                        isGold ? 'bg-[#fff5df] text-[#d4870b]' : 'bg-[#fff0f1] text-[#c91c25]'
                      }`}
                    >
                      <ArrowRight aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" />
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-white px-3 py-3 lg:grid-cols-4 lg:px-7 lg:py-4">
          {branchHighlights.map(({ icon: HighlightIcon, text, title }) => (
            <div className="flex items-center gap-2 px-1 py-2 sm:gap-4 sm:px-5 sm:py-3" key={title}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#efb8bb] bg-[#fff7f7] text-[#b71920] sm:h-12 sm:w-12">
                <HighlightIcon className="h-4 w-4 sm:h-6 sm:w-6" strokeWidth={1.8} />
              </span>
              <span>
                <strong className="block text-[11px] leading-tight text-neutral-950 sm:text-base">
                  {title}
                </strong>
                <span className="mt-0.5 block text-[10px] leading-tight text-neutral-500 sm:text-sm">
                  {text}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function SectionIntro({ eyebrow, text, title }: { eyebrow: string; text: string; title: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c17b1f]">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#941016]">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
    </div>
  )
}
