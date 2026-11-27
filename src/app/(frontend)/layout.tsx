import type { Metadata } from 'next'

import { cn } from '@/utilities/ui'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import { Cormorant_Garamond, Merriweather, Poppins } from 'next/font/google'
import React from 'react'

import { AppToaster } from '@/components/AppToaster'
import { AppVersionConsole } from '@/components/AppVersionConsole'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { UrlSuccessToasts } from '@/components/UrlSuccessToasts'
import { WhatsAppWidget } from '@/components/WhatsAppWidget'
import { Footer } from '@/Footer/Component'
import { Header } from '@/Header/Component'
import { GoogleTracking } from '@/components/GoogleTracking'
import { MetaPixel } from '@/components/MetaPixel'
import { Providers } from '@/providers'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'

import { getServerSideURL } from '@/utilities/getURL'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { siteIcons } from '@/lib/siteIcons'
import { DEFAULT_TWITTER_METADATA } from '@/lib/defaultSocialMetadata'

import './globals.css'

const cormorantGaramond = Cormorant_Garamond({
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-cormorant-garamond',
  weight: ['500', '600', '700'],
})

const merriweather = Merriweather({
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-merriweather',
  weight: ['700'],
})

const poppins = Poppins({
  display: 'swap',
  subsets: ['latin'],
  variable: '--font-poppins',
  weight: ['700', '800'],
})

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const analyticsIds = [
    process.env.NEXT_PUBLIC_GA_PRIMARY_ID,
    process.env.NEXT_PUBLIC_GA_SECONDARY_ID,
  ].filter((id): id is string => Boolean(id))

  return (
    <html
      className={cn(
        'scroll-smooth',
        GeistSans.variable,
        GeistMono.variable,
        cormorantGaramond.variable,
        merriweather.variable,
        poppins.variable,
      )}
      lang="en"
      suppressHydrationWarning
    >
      <body>
        <AppVersionConsole />
        <GoogleTracking analyticsIds={analyticsIds} tagManagerId={process.env.NEXT_PUBLIC_GTM_ID} />
        <MetaPixel pixelId={process.env.NEXT_PUBLIC_META_PIXEL_ID} />
        <StaticSeoScripts path="*" placement="head" />
        <Providers>
          <Header />
          <AppToaster />
          <React.Suspense fallback={null}>
            <UrlSuccessToasts />
          </React.Suspense>
          {children}
          <Footer />
          <WhatsAppWidget />
        </Providers>
        <StaticSeoScripts path="*" placement="footer" />
      </body>
    </html>
  )
}

const fallbackMetadata: Metadata = {
  ...siteIcons,
  metadataBase: new URL(getServerSideURL()),
  openGraph: mergeOpenGraph(),
  twitter: DEFAULT_TWITTER_METADATA,
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('*', fallbackMetadata)
}
