export type AnalyticsEventParameters = Record<string, boolean | number | string | undefined>

declare global {
  interface Window {
    __atticaClickTrackingLoaded?: boolean
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export function trackAnalyticsEvent(eventName: string, parameters: AnalyticsEventParameters = {}) {
  if (typeof window === 'undefined') return

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, parameters)
    return
  }

  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event: eventName, ...parameters })
}
