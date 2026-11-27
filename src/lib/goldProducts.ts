import productData from '@/data/goldProducts.json'

export type GoldProductCategory = 'jewellery' | 'coins' | 'bars' | 'diamonds'

export type GoldProduct = {
  id: string
  slug: string
  category: GoldProductCategory
  name: string
  shortDescription: string
  description: string
  purity: string
  weight: string
  image: string
  imageAlt: string
}

export const goldProducts = productData as GoldProduct[]

export function getGoldProduct(slug: string) {
  return goldProducts.find((product) => product.slug === slug)
}
