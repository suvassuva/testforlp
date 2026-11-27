import type { Metadata } from 'next'
import { getServerSideURL } from './getURL'

export const getDefaultOpenGraphImages = () => [
  {
    url: `${getServerSideURL()}/website-template-OG.webp`,
  },
]

const defaultOpenGraph: Metadata['openGraph'] = {
  type: 'website',
  description: 'A transparent and professional way to sell gold.',
  images: getDefaultOpenGraphImages(),
  siteName: 'Attica',
  title: 'Attica | Trusted Gold Buyers',
}

export const mergeOpenGraph = (og?: Metadata['openGraph']): Metadata['openGraph'] => {
  return {
    ...defaultOpenGraph,
    ...og,
    images: og?.images ? og.images : defaultOpenGraph.images,
  }
}
