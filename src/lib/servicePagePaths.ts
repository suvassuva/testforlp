import servicePagesJson from '@/data/servicePages.json'

type ServicePageRecord = {
  slug: string
}

export const SERVICE_PAGE_PATHS = Object.entries(
  servicePagesJson as Record<string, ServicePageRecord>,
).map(([key, page]) => {
  if (page.slug !== key) {
    throw new Error(`Service page key "${key}" does not match slug "${page.slug}".`)
  }

  return `/services/${page.slug}`
})
