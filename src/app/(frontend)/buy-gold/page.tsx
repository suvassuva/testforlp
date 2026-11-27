import type { Metadata } from 'next'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { createSlug, getBuyGoldCategories, getBuyGoldProducts } from '@/lib/buyGoldProducts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { CircleCheck, IndianRupee, Scale } from 'lucide-react'

import { GoldShopTabs } from './GoldShopTabs'

type SearchParams = Promise<{ category?: string | string[] }>

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function BuyGoldPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams
  const requestedCategory = Array.isArray(query.category) ? query.category[0] : query.category
  const [categories, products] = await Promise.all([getBuyGoldCategories(), getBuyGoldProducts()])
  const initialCategory = getInitialCategorySlug(requestedCategory, categories)

  return (
    <main className="bg-white text-[#27211f]">
      <StaticSeoScripts path="/buy-gold" />
      <section className="bg-[#fff7ed] py-12 md:py-16">
        <div className="container">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
            The Attica Collection
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-neutral-950 md:text-5xl">
            Gold for every occasion and every goal
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-neutral-600">
            Explore our upcoming range of gold jewellery, coins and bars. Product images and online
            purchasing will be added soon.
          </p>

          <div className="mt-8 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold text-[#5b4338]">
            <span className="flex items-center gap-2">
              <CircleCheck className="h-5 w-5 text-[#a80e15]" aria-hidden="true" />
              Trusted purity
            </span>
            <span className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-[#a80e15]" aria-hidden="true" />
              Verified weight
            </span>
            <span className="flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-[#a80e15]" aria-hidden="true" />
              Transparent pricing
            </span>
          </div>
        </div>
      </section>

      <section className="container py-10 md:py-14">
        <GoldShopTabs categories={categories} initialCategory={initialCategory} products={products} />
      </section>
    </main>
  )
}

function getInitialCategorySlug(
  requestedCategory: string | undefined,
  categories: Awaited<ReturnType<typeof getBuyGoldCategories>>,
) {
  if (!requestedCategory) return 'all'

  const normalized = createSlug(requestedCategory)
  const categoryAliases: Record<string, string[]> = {
    bar: ['gold-bars', 'gold-bar', 'bar', 'bars'],
    bars: ['gold-bars', 'gold-bar', 'bars', 'bar'],
    coin: ['gold-coins', 'gold-coin', 'coin', 'coins'],
    coins: ['gold-coins', 'gold-coin', 'coins', 'coin'],
    diamond: ['diamond', 'diamonds'],
    diamonds: ['diamond', 'diamonds'],
    jewellery: ['gold-jewellery', 'jewellery', 'jewelry'],
    jewelry: ['gold-jewellery', 'jewelry', 'jewellery'],
  }
  const categorySlugs = categoryAliases[normalized] ?? [normalized]
  const categorySlug = categorySlugs.find((slug) =>
    categories.some((category) => category.slug === slug),
  )

  return categorySlug ?? 'all'
}

const fallbackMetadata: Metadata = {
  title: 'Buy Gold Jewellery, Coins & Bars | Attica Gold Company',
  description:
    'Explore gold jewellery, coins and gold bars from Attica Gold Company. View upcoming collections and register your interest.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/buy-gold', fallbackMetadata)
}
