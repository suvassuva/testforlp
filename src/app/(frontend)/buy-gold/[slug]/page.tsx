import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { GoldProductDetail } from '@/components/GoldProductDetail'
import { buildBuyGoldProductMetadata } from '@/lib/buyGoldProductSeo'
import { getBuyGoldProduct, getBuyGoldProducts } from '@/lib/buyGoldProducts'

type Args = {
  params: Promise<{ slug: string }>
}

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function GoldProductPage({ params }: Args) {
  const { slug } = await params
  const product = await getBuyGoldProduct(decodeURIComponent(slug))

  if (!product) notFound()

  const relatedProducts = (await getBuyGoldProducts())
    .filter((item) => item.categoryId === product.categoryId && item.id !== product.id)
    .slice(0, 4)

  return <GoldProductDetail product={product} relatedProducts={relatedProducts} />
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { slug } = await params
  const product = await getBuyGoldProduct(decodeURIComponent(slug))

  if (!product) return {}

  return buildBuyGoldProductMetadata(product)
}
