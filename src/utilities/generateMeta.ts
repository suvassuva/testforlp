import type { Metadata } from 'next'

import type { Media, Page, Post, Config } from '../payload-types'

import { mergeOpenGraph } from './mergeOpenGraph'
import { getServerSideURL } from './getURL'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const serverUrl = getServerSideURL()

  let url = serverUrl + '/website-template-OG.webp'

  if (image && typeof image === 'object' && 'url' in image) {
    const ogUrl = image.sizes?.og?.url

    url = ogUrl ? serverUrl + ogUrl : serverUrl + image.url
  }

  return url
}

export const generateMeta = async (args: {
  canonicalURL?: string
  doc: Partial<Page> | Partial<Post> | null
}): Promise<Metadata> => {
  const { canonicalURL: canonicalOverride, doc } = args

  const ogImage = getImageURL(doc?.meta?.image)
  const serverURL = getServerSideURL()
  const canonicalFromMeta = (doc?.meta as { canonicalUrl?: string | null } | undefined)?.canonicalUrl
  const wordpressSourceURL =
    doc && 'wordpressSourceUrl' in doc ? doc.wordpressSourceUrl : undefined
  const slug = Array.isArray(doc?.slug) ? doc.slug.join('/') : doc?.slug
  const canonicalURL =
    canonicalOverride ||
    canonicalFromMeta ||
    wordpressSourceURL ||
    (slug ? `${serverURL}/${slug}/` : `${serverURL}/`)

  const title = doc?.meta?.title ? doc?.meta?.title + ' | Attica' : 'Attica'

  return {
    alternates: {
      canonical: canonicalURL,
    },
    description: doc?.meta?.description,
    openGraph: mergeOpenGraph({
      description: doc?.meta?.description || '',
      images: ogImage
        ? [
            {
              url: ogImage,
            },
          ]
        : undefined,
      title,
      url: canonicalURL,
    }),
    title,
  }
}
