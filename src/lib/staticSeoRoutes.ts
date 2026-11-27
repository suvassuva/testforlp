export const STATIC_SEO_ROUTES = [
  { label: 'Site defaults', path: '*' },
  { label: 'Home page', path: '/' },
  { label: 'About us', path: '/about-us' },
  { label: 'Services', path: '/services' },
  { label: 'Contact us', path: '/contact-us' },
  { label: 'FAQ', path: '/faq' },
  { label: 'Branches', path: '/branches' },
  {
    label: 'SEO: Best gold buyers in Bangalore',
    path: '/branches/karnataka/best-gold-buyers-in-bangalore',
  },
  { label: 'Nearby branches', path: '/nearby' },
  { label: 'Buy gold', path: '/buy-gold' },
  { label: 'Blogs', path: '/blogs' },
  {
    label: 'Article: Gold rate prediction for the next 5 years',
    path: '/blogs/gold-rate-prediction-for-the-next-5-years-in-india',
  },
  {
    label: 'Article: Carrying gold from Dubai to India',
    path: '/blogs/how-much-gold-you-can-carry-from-dubai-to-india',
  },
  { label: 'Ads landing page', path: '/ads' },
  { label: 'Campaign landing page', path: '/lp' },
] as const

export function normalizeSeoPath(value: string) {
  const trimmed = value.trim()
  if (trimmed === '*') return '*'
  if (!trimmed || trimmed === '/') return '/'

  let pathname = trimmed
  try {
    if (/^https?:\/\//i.test(pathname)) pathname = new URL(pathname).pathname
  } catch {
    return ''
  }

  pathname = `/${pathname.replace(/^\/+|\/+$/g, '')}`
  const isConfiguredStaticRoute = STATIC_SEO_ROUTES.some((route) => route.path === pathname)
  return pathname.startsWith('/blogs/') && !isConfiguredStaticRoute ? '' : pathname
}
