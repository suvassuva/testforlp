import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Check, ChevronRight, IndianRupee, ShieldCheck } from 'lucide-react'

import { AddToCartButton } from '@/components/AddToCartButton'
import { getBuyGoldProductPath } from '@/lib/buyGoldProductPaths'
import type { BuyGoldProduct } from '@/lib/buyGoldProducts'
import { formatGramLabel } from '@/lib/productPricing'
import { ProductImageZoom } from '@/app/(frontend)/buy-gold/[slug]/ProductImageZoom'

export function GoldProductDetail({
  product,
  relatedProducts,
}: {
  product: BuyGoldProduct
  relatedProducts: BuyGoldProduct[]
}) {
  const isSoldOut = product.status !== 1

  return (
    <main className="bg-white text-[#27211f]">
      <div className="container py-8 md:py-12">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-neutral-500"
        >
          <Link className="hover:text-[#a80e15]" href="/">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <Link className="hover:text-[#a80e15]" href="/buy-gold">
            Buy Gold
          </Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-neutral-800">{product.name}</span>
        </nav>

        <div className="mt-7 grid gap-8 lg:grid-cols-2 lg:gap-14">
          <ProductImageZoom alt={product.name} src={product.image} />

          <div className="self-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
              {product.categoryLabel}
            </p>
            {isSoldOut ? (
              <span className="mt-3 inline-flex rounded-full bg-[#c64545] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-white">
                Sold Out
              </span>
            ) : null}
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-neutral-950 md:text-4xl">
              {product.name}
            </h1>
            <p className="mt-5 text-base leading-7 text-neutral-600">{product.description}</p>

            <dl className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-[#ead8c4]">
              <div className="bg-[#fff7ed] p-4">
                <dt className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
                  Purity
                </dt>
                <dd className="mt-1 font-bold text-neutral-950">{product.purity}</dd>
              </div>
              <div className="bg-[#fff7ed] p-4">
                <dt className="text-xs font-bold uppercase tracking-[0.14em] text-neutral-500">
                  Gram
                </dt>
                <dd className="mt-1 font-bold text-neutral-950">
                  {product.gram ? formatGramLabel(product.gram) : '-'}
                </dd>
              </div>
            </dl>

            <div className="mt-7">
              <p className="flex items-center gap-2 text-sm font-bold text-neutral-950">
                <IndianRupee className="h-4 w-4 text-[#a80e15]" aria-hidden="true" />
                {product.rate}
              </p>
              <p className="mt-1 text-xs leading-5 text-neutral-500">
                Final price and availability will be confirmed before purchase.
              </p>
            </div>

            <AddToCartButton
              className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#a80e15] px-6 text-sm font-bold text-white transition hover:bg-[#7f0910] sm:w-auto"
              disabled={isSoldOut}
              iconClassName="h-5 w-5"
              product={product}
            />

            <div className="mt-7 space-y-3 border-t border-[#ead8c4] pt-6 text-sm text-neutral-600">
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#a80e15]" aria-hidden="true" />
                Purity and trust backed by Attica
              </p>
              <p className="flex items-center gap-2">
                <Check className="h-5 w-5 text-[#a80e15]" aria-hidden="true" />
                Product details confirmed before purchase
              </p>
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section
            className="mt-16 border-t border-[#ead8c4] pt-10"
            aria-labelledby="related-title"
          >
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                  You may also like
                </p>
                <h2 className="mt-2 text-2xl font-bold text-neutral-950" id="related-title">
                  Related products
                </h2>
              </div>
              <Link
                className="hidden items-center gap-2 text-sm font-bold text-[#a80e15] sm:inline-flex"
                href={`/buy-gold?category=${product.categorySlug}`}
              >
                View category
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {relatedProducts.map((related) => {
                const isRelatedSoldOut = related.status !== 1

                return (
                  <article className="group" key={related.id}>
                    <Link
                      className="relative block aspect-[4/5] overflow-hidden rounded-xl bg-[#2b080a]"
                      href={getBuyGoldProductPath(related.slug)}
                    >
                      {isRelatedSoldOut ? (
                        <span className="absolute right-2 top-2 z-10 rounded-full bg-[#c64545] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white shadow-md">
                          Sold Out
                        </span>
                      ) : null}
                      <Image
                        alt={related.name}
                        className={`object-cover transition duration-500 group-hover:scale-[1.025] ${
                          isRelatedSoldOut ? 'opacity-70 grayscale-[25%]' : ''
                        }`}
                        fill
                        sizes="(max-width: 767px) 50vw, 25vw"
                        src={related.image}
                      />
                    </Link>
                    <h3 className="mt-3 text-sm font-bold leading-5 text-neutral-950">
                      <Link href={getBuyGoldProductPath(related.slug)}>{related.name}</Link>
                    </h3>
                    <p className="mt-1 text-xs text-neutral-500">
                      {related.purity}
                      {related.gram ? ` • ${formatGramLabel(related.gram)}` : ''}
                    </p>
                  </article>
                )
              })}
            </div>
          </section>
        )}

        <Link
          className="mt-10 inline-flex items-center gap-2 text-sm font-bold text-[#a80e15]"
          href="/buy-gold"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all products
        </Link>
      </div>
    </main>
  )
}
