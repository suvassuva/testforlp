export function normalizeMetaPixelID(value: string | null | undefined) {
  const pixelID = value?.trim() || ''
  return /^\d{5,20}$/.test(pixelID) ? pixelID : ''
}

export function buildMetaPixelBootstrap(pixelID: string) {
  const normalizedPixelID = normalizeMetaPixelID(pixelID)
  if (!normalizedPixelID) return ''

  return `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');window.fbq('init','${normalizedPixelID}');`
}

export function getMetaPixelNoScriptURL(pixelID: string) {
  const normalizedPixelID = normalizeMetaPixelID(pixelID)
  if (!normalizedPixelID) return ''

  const url = new URL(`https://www.facebook.com/tr/`)
  url.searchParams.set('id', normalizedPixelID)
  url.searchParams.set('ev', 'PageView')
  url.searchParams.set('noscript', '1')
  return url.toString()
}
