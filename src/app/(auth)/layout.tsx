import type { Metadata } from 'next'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'
import React from 'react'

import { AppToaster } from '@/components/AppToaster'
import { UrlSuccessToasts } from '@/components/UrlSuccessToasts'
import { Providers } from '@/providers'
import { siteIcons } from '@/lib/siteIcons'
import { NOINDEX_FOLLOW_ROBOTS } from '@/lib/noIndexMetadata'
import { cn } from '@/utilities/ui'

import '../(frontend)/globals.css'

export const metadata: Metadata = {
  ...siteIcons,
  robots: NOINDEX_FOLLOW_ROBOTS,
  title: 'Login | Attica Gold Company',
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className={cn(GeistSans.variable, GeistMono.variable)} lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          <AppToaster />
          <React.Suspense fallback={null}>
            <UrlSuccessToasts />
          </React.Suspense>
          {children}
        </Providers>
      </body>
    </html>
  )
}
