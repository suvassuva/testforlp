'use client'

import Script from 'next/script'
import { usePathname, useSearchParams } from 'next/navigation'
import React, { useEffect, useState } from 'react'

import { trackAnalyticsEvent } from '@/lib/analytics'

type GoogleTrackingProps = {
  analyticsIds: string[]
  tagManagerId?: string
}

const downloadPattern = /\.(pdf|docx?|xlsx?|pptx?|zip|rar|csv|jpg|jpeg|png|webp)$/i

function cleanText(value: string) {
  return value.replace(/\s+/g, ' ').trim().slice(0, 100)
}

function elementLabel(element: HTMLElement) {
  const value = element instanceof HTMLInputElement ? element.value : ''
  return cleanText(
    element.getAttribute('aria-label') ||
      element.textContent ||
      value ||
      element.title ||
      '',
  )
}

function clickType(element: HTMLElement, href: string) {
  const normalizedHref = href.toLowerCase()
  const label = elementLabel(element)

  if (normalizedHref.startsWith('tel:') || /call|phone/i.test(label)) return 'phone'
  if (normalizedHref.startsWith('mailto:') || /email|mail/i.test(label)) return 'email'
  if (
    normalizedHref.includes('wa.me') ||
    normalizedHref.includes('whatsapp') ||
    /whatsapp/i.test(label)
  ) {
    return 'whatsapp'
  }
  if (downloadPattern.test(normalizedHref.split('?')[0])) return 'download'
  if (element.matches('button, input[type="button"], input[type="submit"], [role="button"]')) {
    return element.closest('form') ? 'form_submit' : 'button'
  }
  if (href) {
    try {
      return new URL(href, window.location.href).hostname === window.location.hostname
        ? 'internal'
        : 'outbound'
    } catch {
      return 'link'
    }
  }
  return 'click'
}

function RoutePageView() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const search = searchParams.toString()

  useEffect(() => {
    const pagePath = search ? `${pathname}?${search}` : pathname
    trackAnalyticsEvent('page_view', {
      page_location: window.location.href,
      page_path: pagePath,
      page_title: document.title,
    })
  }, [pathname, search])

  return null
}

function ClickTracking() {
  useEffect(() => {
    if (window.__atticaClickTrackingLoaded) return
    window.__atticaClickTrackingLoaded = true

    const recentClicks = new Map<string, ReturnType<typeof setTimeout>>()

    const trackClick = (element: HTMLElement) => {
      const href =
        element instanceof HTMLAnchorElement ? element.href : element.getAttribute('href') || ''
      const type = clickType(element, href)
      const text = elementLabel(element)
      let domain = ''

      if (href) {
        try {
          domain = new URL(href, window.location.href).hostname
        } catch {
          domain = ''
        }
      }

      const parameters = {
        click_text: text,
        click_type: type,
        link_domain: domain,
        link_url: href.slice(0, 300),
        page_location: window.location.href,
        page_title: document.title,
      }
      const clickKey = [type, text, parameters.link_url, parameters.page_location].join('|')
      if (recentClicks.has(clickKey)) return

      recentClicks.set(
        clickKey,
        setTimeout(() => recentClicks.delete(clickKey), 1000),
      )
      trackAnalyticsEvent('attica_click', parameters)
    }

    const handleClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const element = event.target.closest<HTMLElement>(
        'a, button, input[type="button"], input[type="submit"], [role="button"]',
      )
      if (!element) return

      const schedule =
        typeof window.requestIdleCallback === 'function'
          ? window.requestIdleCallback
          : (callback: () => void) => setTimeout(callback, 0)
      schedule(() => trackClick(element))
    }

    document.addEventListener('click', handleClick, { passive: true })
    return () => {
      document.removeEventListener('click', handleClick)
      for (const timeout of recentClicks.values()) clearTimeout(timeout)
      recentClicks.clear()
      window.__atticaClickTrackingLoaded = false
    }
  }, [])

  return null
}

export function GoogleTracking({ analyticsIds, tagManagerId }: GoogleTrackingProps) {
  const [analyticsReady, setAnalyticsReady] = useState(false)
  const validAnalyticsIds = analyticsIds.filter((id) => /^G-[A-Z0-9]+$/i.test(id))
  const validTagManagerId =
    tagManagerId && /^GTM-[A-Z0-9]+$/i.test(tagManagerId) ? tagManagerId : ''

  if (!validAnalyticsIds.length && !validTagManagerId) return null

  const analyticsBootstrap = validAnalyticsIds.length
    ? `window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};window.gtag('js',new Date());${validAnalyticsIds
        .map((id) => `window.gtag('config','${id}',{send_page_view:false});`)
        .join('')}`
    : ''

  const tagManagerBootstrap = validTagManagerId
    ? `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${validTagManagerId}');`
    : ''

  return (
    <>
      {validAnalyticsIds.length ? (
        <>
          <Script
            id="attica-google-analytics-bootstrap"
            onReady={() => setAnalyticsReady(true)}
            strategy="lazyOnload"
          >
            {analyticsBootstrap}
          </Script>
          <Script
            id="attica-google-analytics-library"
            src={`https://www.googletagmanager.com/gtag/js?id=${validAnalyticsIds[0]}`}
            strategy="lazyOnload"
          />
          {analyticsReady ? (
            <React.Suspense fallback={null}>
              <RoutePageView />
            </React.Suspense>
          ) : null}
        </>
      ) : null}
      {validTagManagerId ? (
        <>
          <Script id="attica-google-tag-manager" strategy="lazyOnload">
            {tagManagerBootstrap}
          </Script>
          <noscript>
            <iframe
              aria-hidden="true"
              height="0"
              src={`https://www.googletagmanager.com/ns.html?id=${validTagManagerId}`}
              style={{ display: 'none', visibility: 'hidden' }}
              title="Google Tag Manager"
              width="0"
            />
          </noscript>
        </>
      ) : null}
      <ClickTracking />
    </>
  )
}
