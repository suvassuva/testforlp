import { getBranchDetailPath } from '@/lib/branchSlug'
import { getServerSideURL } from '@/utilities/getURL'

export const ATTICA_CONTACT_NUMBER = '+91 8880 300 300'

export type BranchStructuredDataSource = {
  addressline: string
  area: string
  branch_id: string
  branch_name: string | null
  city: string
  latitude: string | null
  longitude: string | null
  pincode: string
  state: string
  timings: string | null
  url: string | null
}

function trimmed(value: string | null | undefined) {
  const result = value?.trim()
  return result || undefined
}

function absoluteURL(path: string, siteURL: string) {
  return new URL(path, `${siteURL}/`).toString()
}

function validWebURL(value: string | null) {
  const candidate = trimmed(value)
  if (!candidate) return undefined

  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : undefined
  } catch {
    return undefined
  }
}

function coordinate(value: string | null, minimum: number, maximum: number) {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= minimum && parsed <= maximum ? parsed : undefined
}

function twentyFourHourTime(hourValue: string, minuteValue: string, periodValue: string) {
  const hour = Number(hourValue)
  const minute = Number(minuteValue)
  const period = periodValue.toUpperCase()

  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return undefined

  const normalizedHour = (hour % 12) + (period === 'PM' ? 12 : 0)
  return `${String(normalizedHour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`
}

export function parseBranchOpeningHours(timings: string | null) {
  const match = timings
    ?.trim()
    .match(
      /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*[-\u2013\u2014]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i,
    )

  if (!match) return undefined

  const opens = twentyFourHourTime(match[1], match[2] || '00', match[3])
  const closes = twentyFourHourTime(match[4], match[5] || '00', match[6])
  if (!opens || !closes) return undefined

  return {
    '@type': 'OpeningHoursSpecification',
    closes,
    opens,
  }
}

export function buildBranchStructuredData(branch: BranchStructuredDataSource) {
  const siteURL = getServerSideURL()
  const canonicalURL = absoluteURL(getBranchDetailPath(branch), siteURL)
  const branchTitle = trimmed(branch.branch_name) || `${branch.area.trim()} Branch`
  const addressLine = trimmed(branch.addressline)
  const area = trimmed(branch.area)
  const streetAddress = [addressLine, area]
    .filter((value, index, values): value is string => {
      if (!value) return false
      if (index > 0 && addressLine?.toLowerCase().includes(value.toLowerCase())) return false
      return (
        values.findIndex((candidate) => candidate?.toLowerCase() === value.toLowerCase()) === index
      )
    })
    .join(', ')
  const latitude = coordinate(branch.latitude, -90, 90)
  const longitude = coordinate(branch.longitude, -180, 180)
  const openingHoursSpecification = parseBranchOpeningHours(branch.timings)
  const mapURL = validWebURL(branch.url)

  return {
    '@context': 'https://schema.org',
    '@id': `${canonicalURL}#localbusiness`,
    '@type': 'LocalBusiness',
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'IN',
      ...(trimmed(branch.city) ? { addressLocality: branch.city.trim() } : {}),
      ...(trimmed(branch.state) ? { addressRegion: branch.state.trim() } : {}),
      ...(trimmed(branch.pincode) ? { postalCode: branch.pincode.trim() } : {}),
      ...(streetAddress ? { streetAddress } : {}),
    },
    ...(trimmed(branch.branch_id) ? { branchCode: branch.branch_id.trim() } : {}),
    ...(latitude !== undefined && longitude !== undefined
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude,
            longitude,
          },
        }
      : {}),
    ...(mapURL ? { hasMap: mapURL } : {}),
    image: `${siteURL}/attica_logo.png`,
    name: `Attica Gold Company - ${branchTitle}`,
    ...(openingHoursSpecification ? { openingHoursSpecification } : {}),
    parentOrganization: {
      '@id': `${siteURL}/#organization`,
      '@type': 'Organization',
      name: 'Attica Gold Company',
      url: `${siteURL}/`,
    },
    telephone: ATTICA_CONTACT_NUMBER,
    url: canonicalURL,
  }
}
