'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, type SVGProps } from 'react'
import { ArrowLeft, ArrowRight, Box, Coins, Gem } from 'lucide-react'

function GoldJewelleryIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
      {...props}
    >
      <path d="M4 4.5c.7 6 3.6 9.5 8 9.5s7.3-3.5 8-9.5" />
      <path d="M7 5.5c.8 3.7 2.4 5.5 5 5.5s4.2-1.8 5-5.5" />
      <circle cx="12" cy="16.5" r="2.5" />
    </svg>
  )
}

const collections = [
  {
    icon: GoldJewelleryIcon,
    title: 'Gold Jewellery',
    image: '/jewellary/jewellary_earrings.jpg',
    imageAlt: 'Traditional temple-style gold earrings',
    href: '/buy-gold?category=jewellery',
  },
  {
    icon: Coins,
    title: 'Gold Coins',
    image: '/jewellary/999_24k_coin.jpg',
    imageAlt: 'Attica 24K fine gold coin',
    href: '/buy-gold?category=coins',
  },
  {
    icon: Box,
    title: 'Gold Bars',
    image: '/jewellary/999_24k_bar.jpg',
    imageAlt: 'Attica 24K fine gold bar',
    href: '/buy-gold?category=bars',
  },
  {
    icon: Gem,
    title: 'Diamonds',
    image: '/jewellary/diamond.jpg',
    imageAlt: 'Attica diamond collection',
    href: '/buy-gold?category=diamond',
  },
]

export function HomeGoldShop() {
  const marqueeRef = useRef<HTMLDivElement>(null)
  const marqueeTrackRef = useRef<HTMLDivElement>(null)

  const moveCarousel = (direction: -1 | 1) => {
    const track = marqueeTrackRef.current
    if (!track) return

    const animation = track.getAnimations()[0]
    const firstGroup = track.firstElementChild as HTMLElement | null
    const firstCard = firstGroup?.querySelector('article')
    const duration = animation?.effect?.getTiming().duration

    if (animation && typeof duration === 'number' && firstGroup && firstCard) {
      const gap = Number.parseFloat(window.getComputedStyle(firstGroup).columnGap) || 0
      const step = firstCard.getBoundingClientRect().width + gap
      const currentTime = typeof animation.currentTime === 'number' ? animation.currentTime : 0
      const nextTime =
        (currentTime + direction * duration * (step / firstGroup.scrollWidth)) % duration

      animation.currentTime = nextTime < 0 ? nextTime + duration : nextTime
      return
    }

    marqueeRef.current?.scrollBy({ left: direction * 220, behavior: 'smooth' })
  }

  return (
    <section aria-labelledby="gold-collection-heading" className="bg-[#fff7ed] py-14 md:py-16">
      <div className="container">
        <div className="mx-auto max-w-3xl text-center">
          <div className="flex items-center justify-center gap-4 text-sm font-bold uppercase tracking-[0.12em] text-[#cc8b24]">
            <span className="h-px w-16 bg-[#d7a04a]" />
            Gold for every occasion
            <span className="h-px w-16 bg-[#d7a04a]" />
          </div>
          <h2
            className="mt-3 text-3xl font-bold leading-tight tracking-tight text-neutral-950 md:text-4xl xl:text-5xl"
            id="gold-collection-heading"
          >
            Explore the <span className="text-[#b71920]">Attica Gold Collection</span>
          </h2>
          <div className="mt-5 flex items-center justify-center">
            <span className="h-px w-20 bg-[#e0ae55]" />
            <span className="h-2 w-2 rotate-45 bg-[#e0ae55]" />
            <span className="h-px w-20 bg-[#e0ae55]" />
          </div>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-neutral-600 md:text-lg">
            Discover jewellery, coins, gold bars and diamonds selected for celebrations, meaningful
            gifts and lasting value.
          </p>
        </div>

        <div className="mt-10 grid gap-7 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-center lg:gap-8">
          <Link
            aria-label="Explore the Attica Collection"
            className="group relative mx-auto block aspect-square w-full max-w-[300px] overflow-hidden rounded-xl lg:mx-0"
            href="/buy-gold"
          >
            <Image
              alt="Attica Collection — shop jewellery categories and explore all"
              className="object-cover transition duration-500 group-hover:scale-[1.02]"
              fill
              sizes="300px"
              src="/jewellary/banner.jpg"
              unoptimized={process.env.NODE_ENV === 'development'}
            />
          </Link>

          <div className="min-w-0 lg:relative lg:flex lg:self-stretch lg:items-center">
            <div className="mb-5 flex items-center justify-end gap-2 lg:absolute lg:-right-2 lg:-top-5 lg:z-10 lg:mb-0">
              <button
                aria-label="Previous category"
                className="flex h-10 w-9 items-center justify-center text-[#2a090a] transition hover:text-[#b71920]"
                onClick={() => moveCarousel(-1)}
                type="button"
              >
                <ArrowLeft aria-hidden="true" className="h-5 w-5" />
              </button>
              <button
                aria-label="Next category"
                className="flex h-10 w-9 items-center justify-center text-[#2a090a] transition hover:text-[#b71920]"
                onClick={() => moveCarousel(1)}
                type="button"
              >
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>

            <div
              aria-label="Gold collection categories"
              className="home-gold-marquee w-full overflow-hidden"
              ref={marqueeRef}
            >
              <div className="home-gold-marquee-track flex w-max" ref={marqueeTrackRef}>
                {[false, true].map((isDuplicate) => (
                  <div
                    aria-hidden={isDuplicate || undefined}
                    className="flex shrink-0 gap-3 pr-3 sm:gap-4 sm:pr-4 xl:gap-6 xl:pr-6"
                    key={isDuplicate ? 'duplicate' : 'primary'}
                  >
                    {collections.map(
                      ({ icon: CategoryIcon, title, image, imageAlt, href }, index) => (
                        <article
                          className="group w-[165px] shrink-0 sm:w-[190px] lg:w-[205px]"
                          key={title}
                        >
                          <Link
                            aria-label={`Explore ${title}`}
                            className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-transparent"
                            href={href}
                            tabIndex={isDuplicate ? -1 : undefined}
                          >
                            <Image
                              alt={imageAlt}
                              className="object-cover transition duration-500 group-hover:scale-[1.03]"
                              fill
                              priority={!isDuplicate && index === 0}
                              sizes="(max-width: 639px) 165px, (max-width: 1023px) 190px, 25vw"
                              src={image}
                              unoptimized={process.env.NODE_ENV === 'development'}
                            />
                            <span className="absolute inset-x-0 top-3 flex justify-center px-2 sm:top-4 sm:px-3">
                              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#250809]/85 px-2.5 py-1.5 text-white backdrop-blur-md sm:px-3 sm:py-2">
                                <CategoryIcon
                                  aria-hidden="true"
                                  className="h-[18px] w-[18px] shrink-0 text-[#f3bc4d] sm:h-5 sm:w-5"
                                  strokeWidth={1.8}
                                />
                                <strong className="whitespace-nowrap text-xs font-bold leading-none sm:text-[13px]">
                                  {title}
                                </strong>
                              </span>
                            </span>
                            <span className="absolute bottom-3 left-1/2 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full bg-[#efb63f] text-[#2a090a] transition duration-300 group-hover:scale-105 group-hover:bg-white sm:bottom-4 sm:h-10 sm:w-10">
                              <ArrowRight
                                aria-hidden="true"
                                className="h-4 w-4 stroke-[2.5] transition-transform duration-300 group-hover:translate-x-0.5"
                              />
                            </span>
                          </Link>
                        </article>
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
