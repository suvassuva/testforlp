'use client'

import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import {
  buildMetaPixelBootstrap,
  getMetaPixelNoScriptURL,
  normalizeMetaPixelID,
} from '@/lib/metaPixel'

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

function MetaPageView() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const search = searchParams.toString()

  useEffect(() => {
    window.fbq?.('track', 'PageView')
  }, [pathname, search])

  return null
}

export function MetaPixel({ pixelId }: { pixelId?: string }) {
  const [pixelReady, setPixelReady] = useState(false)
  const validPixelID = normalizeMetaPixelID(pixelId)

  if (!validPixelID) return null

  return (
    <>
      <Script id="attica-meta-pixel" onReady={() => setPixelReady(true)} strategy="lazyOnload">
        {buildMetaPixelBootstrap(validPixelID)}
      </Script>
      {pixelReady ? (
        <React.Suspense fallback={null}>
          <MetaPageView />
        </React.Suspense>
      ) : null}
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt=""
          height="1"
          src={getMetaPixelNoScriptURL(validPixelID)}
          style={{ display: 'none' }}
          width="1"
        />
      </noscript>
    </>
  )
}
