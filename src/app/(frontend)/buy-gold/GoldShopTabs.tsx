'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Box, Coins, Gem, LayoutGrid, RectangleHorizontal } from 'lucide-react'
import { useState } from 'react'

import { ChevronLeft, ChevronRight } from 'lucide-react'

import { AddToCartButton } from '@/components/AddToCartButton'
import { getBuyGoldProductPath } from '@/lib/buyGoldProductPaths'
import type { BuyGoldCategory, BuyGoldProduct } from '@/lib/buyGoldProducts'
import { formatGramLabel } from '@/lib/productPricing'

type CategoryKey = 'all' | string

const PRODUCTS_PER_PAGE = 15 // 5 columns x 3 rows

function getCategoryIcon(category: BuyGoldCategory) {
  const value = `${category.icon} ${category.label}`.toLowerCase()

  if (value.includes('coin')) return Coins
  if (value.includes('bar') || value.includes('biscuit')) return RectangleHorizontal
  if (value.includes('diamond')) return Gem
  if (value.includes('jewel') || value.includes('earring') || value.includes('ring')) return Gem

  return Box
}

function getCategoryDescription(category: BuyGoldCategory | null) {
  if (!category) {
    return 'Explore our complete collection of gold jewellery, coins and investment bars.'
  }

  return `Explore products in ${category.label}.`
}
export function GoldShopTabs({
  categories,
  initialCategory = 'all',
  products,
}: {
  categories: BuyGoldCategory[]
  initialCategory?: string
  products: BuyGoldProduct[]
}) {
  const validCategory = categories.some((category) => category.slug === initialCategory)
  const [activeCategory, setActiveCategory] = useState<CategoryKey>(
    initialCategory === 'all' || validCategory ? initialCategory : 'all',
  )
  const active = categories.find((category) => category.slug === activeCategory) ?? null
  const filteredProducts =
    activeCategory === 'all'
      ? products
      : products.filter((product) => product.categorySlug === activeCategory)

  const [page, setPage] = useState(1)
  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE))
  const currentPage = Math.min(page, pageCount)
  const visibleProducts = filteredProducts.slice(
    (currentPage - 1) * PRODUCTS_PER_PAGE,
    currentPage * PRODUCTS_PER_PAGE,
  )

  function selectCategory(next: CategoryKey) {
    setActiveCategory(next)
    setPage(1)
  }

  function goToPage(next: number) {
    setPage(Math.min(Math.max(1, next), pageCount))
    if (typeof window !== 'undefined') {
      window.scrollTo({ behavior: 'smooth', top: 0 })
    }
  }

  return (
    <>
      <div
        aria-label="Gold product categories"
        className="flex gap-2 overflow-x-auto border-b border-[#ead8c4]"
        role="tablist"
      >
        <button
          aria-controls="panel-all"
          aria-selected={activeCategory === 'all'}
          className={`relative inline-flex min-h-12 shrink-0 items-center gap-2 px-4 text-sm font-bold transition sm:px-6 ${
            activeCategory === 'all'
              ? 'text-[#a80e15] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#a80e15]'
              : 'text-neutral-500 hover:text-neutral-900'
          }`}
          id="tab-all"
          onClick={() => selectCategory('all')}
          role="tab"
          type="button"
        >
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          All
        </button>

        {categories.map((category) => {
          const Icon = getCategoryIcon(category)

          return (
            <button
              aria-controls={`panel-${category.slug}`}
              aria-selected={activeCategory === category.slug}
              className={`relative inline-flex min-h-12 shrink-0 items-center gap-2 px-4 text-sm font-bold transition sm:px-6 ${
                activeCategory === category.slug
                  ? 'text-[#a80e15] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[#a80e15]'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
              id={`tab-${category.slug}`}
              key={category.id}
              onClick={() => selectCategory(category.slug)}
              role="tab"
              type="button"
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {category.label}
            </button>
          )
        })}
      </div>

      <section
        aria-labelledby={`tab-${activeCategory}`}
        className="pt-8"
        id={`panel-${activeCategory}`}
        role="tabpanel"
      >
        <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-neutral-950">
              {active?.label ?? 'All Gold Products'}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-neutral-600">
              {getCategoryDescription(active)}
            </p>
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#bd7b20]">
            {filteredProducts.length} products
          </p>
        </div>

        {visibleProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-5">
            {visibleProducts.map((product, index) => {
              const isSoldOut = product.status !== 1

              return (
                <article className="group min-w-0" key={product.id}>
                  <Link
                    className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-[#3b0b0d]"
                    href={getBuyGoldProductPath(product.slug)}
                  >
                    {isSoldOut ? <SoldOutBadge /> : null}
                    <Image
                      alt={product.name}
                      className={`object-cover transition duration-500 group-hover:scale-[1.025] ${
                        isSoldOut ? 'opacity-70 grayscale-[25%]' : ''
                      }`}
                      fill
                      priority={index < 2}
                      sizes="(max-width: 639px) 50vw, (max-width: 767px) 33vw, 20vw"
                      src={product.image}
                    />
                  </Link>
                  <h3 className="mt-3 text-sm font-bold leading-5 text-neutral-950 sm:text-base sm:leading-6">
                    <Link
                      className="line-clamp-2 min-h-[2.5rem] sm:min-h-[3rem]"
                      href={getBuyGoldProductPath(product.slug)}
                    >
                      {product.name}
                    </Link>
                  </h3>
                  <p className="mt-1 text-xs text-neutral-500">
                    {product.purity} {product.gram ? `• ${formatGramLabel(product.gram)}` : ''}
                  </p>
                  <AddToCartButton
                    className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-[#a80e15] px-4 text-sm font-bold text-white transition hover:bg-[#7f0910] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a80e15]"
                    disabled={isSoldOut}
                    product={product}
                  />
                </article>
              )
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-[#ead8c4] bg-[#fffaf4] px-4 py-10 text-center text-sm font-semibold text-neutral-600">
            No products found.
          </div>
        )}

        {pageCount > 1 ? (
          <Pagination currentPage={currentPage} onPageChange={goToPage} pageCount={pageCount} />
        ) : null}
      </section>
    </>
  )
}

function Pagination({
  currentPage,
  onPageChange,
  pageCount,
}: {
  currentPage: number
  onPageChange: (page: number) => void
  pageCount: number
}) {
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1)

  return (
    <nav aria-label="Product pages" className="mt-10 flex items-center justify-center gap-2">
      <button
        aria-label="Previous page"
        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#ead8c4] text-neutral-700 transition hover:bg-[#fffaf4] disabled:cursor-not-allowed disabled:opacity-40"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        type="button"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>

      {pages.map((pageNumber) => {
        const isActive = pageNumber === currentPage

        return (
          <button
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex h-10 min-w-10 items-center justify-center rounded-md px-3 text-sm font-bold transition ${
              isActive
                ? 'bg-[#a80e15] text-white'
                : 'border border-[#ead8c4] text-neutral-700 hover:bg-[#fffaf4]'
            }`}
            key={pageNumber}
            onClick={() => onPageChange(pageNumber)}
            type="button"
          >
            {pageNumber}
          </button>
        )
      })}

      <button
        aria-label="Next page"
        className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#ead8c4] text-neutral-700 transition hover:bg-[#fffaf4] disabled:cursor-not-allowed disabled:opacity-40"
        disabled={currentPage >= pageCount}
        onClick={() => onPageChange(currentPage + 1)}
        type="button"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </nav>
  )
}

function SoldOutBadge() {
  return (
    <span className="absolute right-2 top-2 z-10 rounded-full bg-[#c64545] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-md">
      Sold Out
    </span>
  )
}
