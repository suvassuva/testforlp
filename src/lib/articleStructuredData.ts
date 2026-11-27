import type { Media, Post } from '@/payload-types'
import { formatPublicAuthorName } from '@/utilities/formatPublicAuthorName'
import { getServerSideURL } from '@/utilities/getURL'
import { getPostPublicPath } from '@/lib/postCanonicalPath'

function absoluteURL(value: string, siteURL: string) {
  return new URL(value, `${siteURL}/`).toString()
}

function mediaURL(media: Media | number | null | undefined, siteURL: string) {
  if (!media || typeof media === 'number') return undefined
  const value = media.sizes?.og?.url || media.url
  return value ? absoluteURL(value, siteURL) : undefined
}

export function getPostCanonicalURL(post: Pick<Post, 'meta' | 'slug' | 'wordpressSourceUrl'>) {
  const siteURL = getServerSideURL()
  return `${siteURL.replace(/\/$/, '')}${getPostPublicPath(post)}`
}

export function buildArticleStructuredData(post: Post) {
  const siteURL = getServerSideURL()
  const canonicalURL = getPostCanonicalURL(post)
  const authorName = formatPublicAuthorName(
    post.populatedAuthors?.find((author) => author.name)?.name || post.wordpressAuthorName,
  )
  const image = mediaURL(post.heroImage || post.meta?.image, siteURL)
  const description = post.meta?.description || post.excerpt || undefined

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@id': `${canonicalURL}#article`,
        '@type': 'BlogPosting',
        author: authorName
          ? {
              '@type': 'Person',
              name: authorName,
            }
          : {
              '@type': 'Organization',
              name: 'Attica Gold Company',
              url: `${siteURL}/`,
            },
        ...(post.publishedAt || post.createdAt
          ? { datePublished: post.publishedAt || post.createdAt }
          : {}),
        ...(post.wordpressModifiedAt || post.updatedAt
          ? { dateModified: post.wordpressModifiedAt || post.updatedAt }
          : {}),
        ...(description ? { description } : {}),
        headline: post.title,
        ...(image ? { image: [image] } : {}),
        mainEntityOfPage: {
          '@id': canonicalURL,
          '@type': 'WebPage',
        },
        publisher: {
          '@id': `${siteURL}/#organization`,
          '@type': 'Organization',
          logo: {
            '@type': 'ImageObject',
            url: `${siteURL}/attica_logo.png`,
          },
          name: 'Attica Gold Company',
          url: `${siteURL}/`,
        },
        url: canonicalURL,
      },
      {
        '@id': `${canonicalURL}#breadcrumb`,
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            item: `${siteURL}/`,
            name: 'Home',
            position: 1,
          },
          {
            '@type': 'ListItem',
            item: `${siteURL}/blogs/`,
            name: 'Blogs',
            position: 2,
          },
          {
            '@type': 'ListItem',
            item: canonicalURL,
            name: post.title,
            position: 3,
          },
        ],
      },
    ],
  }
}

export function serializeStructuredData(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
