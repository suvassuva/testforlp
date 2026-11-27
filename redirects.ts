import type { NextConfig } from 'next'

export const redirects: NonNullable<NextConfig['redirects']> = async () => {
  const internetExplorerRedirect = {
    destination: '/ie-incompatible.html',
    has: [
      {
        type: 'header' as const,
        key: 'user-agent',
        value: '(.*Trident.*)', // all ie browsers
      },
    ],
    permanent: false,
    source: '/:path((?!ie-incompatible.html$).*)', // all pages except the incompatibility page
  }

  return [
    {
      destination: '/about-us/',
      permanent: true,
      source: '/about',
    },
    {
      destination: '/blogs/',
      permanent: true,
      source: '/blog',
    },
    {
      // Preserve the page number when moving WordPress blog archives.
      destination: '/blogs/page/:pageNumber/',
      permanent: true,
      source: '/blog/page/:pageNumber',
    },
    {
      destination: '/blogs/gold-rate-prediction-for-the-next-5-years-in-india/',
      permanent: true,
      source: '/gold-rate-prediction-for-the-next-5-years-in-india',
    },
    {
      destination: '/blogs/how-much-gold-you-can-carry-from-dubai-to-india/',
      permanent: true,
      source: '/how-much-gold-you-can-carry-from-dubai-to-india',
    },
    {
      destination: '/blogs/81-gram-gold-price-today/',
      permanent: true,
      source: '/blog/81-gram-gold-price-today',
    },
    {
      // Preserve sitemap discovery from the former Rank Math sitemap index URL.
      destination: '/sitemap.xml',
      permanent: true,
      source: '/sitemap_index.xml',
    },
    internetExplorerRedirect,
  ]
}
