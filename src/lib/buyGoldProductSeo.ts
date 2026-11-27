import type { Metadata } from 'next'

import { getBuyGoldProductPath } from '@/lib/buyGoldProductPaths'
import type { BuyGoldProduct } from '@/lib/buyGoldProducts'
import { getServerSideURL } from '@/utilities/getURL'

export { getBuyGoldProductPath } from '@/lib/buyGoldProductPaths'

export function getBuyGoldProductCanonicalURL(slug: string, siteURL = getServerSideURL()) {
  return `${siteURL}${getBuyGoldProductPath(slug)}/`
}

export function buildBuyGoldProductMetadata(
  product: Pick<BuyGoldProduct, 'description' | 'image' | 'name' | 'slug'>,
): Metadata {
  const canonicalURL = getBuyGoldProductCanonicalURL(product.slug)

  return {
    alternates: {
      canonical: canonicalURL,
    },
    description: product.description,
    openGraph: {
      description: product.description,
      images: [{ alt: product.name, url: product.image }],
      title: product.name,
      url: canonicalURL,
    },
    title: `${product.name} | Attica Gold Company`,
  }
}
