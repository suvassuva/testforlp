import type { Metadata } from 'next'

export const siteIcons: Pick<Metadata, 'appleWebApp' | 'icons' | 'manifest' | 'other'> = {
  appleWebApp: {
    capable: true,
    title: 'Attica Gold Company',
  },
  icons: {
    apple: [{ sizes: '180x180', url: '/apple-touch-icon.png' }],
    icon: [
      { type: 'image/svg+xml', url: '/favicon.svg' },
      { sizes: '96x96', type: 'image/png', url: '/favicon-96x96.png' },
      { sizes: 'any', url: '/favicon.ico' },
    ],
    shortcut: [{ url: '/favicon.ico' }],
  },
  manifest: '/site.webmanifest',
  other: {
    'theme-color': '#ffffff',
  },
}
