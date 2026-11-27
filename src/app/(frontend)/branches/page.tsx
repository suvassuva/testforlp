import type { Metadata } from 'next'

import { permanentRedirect } from 'next/navigation'

import {
  BranchDirectory,
  queryBranchCityBySlugs,
} from './BranchDirectory'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { getBranchCityPath, toBranchSlug } from '@/lib/branchSlug'

export const dynamic = 'force-dynamic'

type SearchParams = Promise<{
  city?: string
  page?: string
  search?: string
  state?: string
}>

export default async function BranchesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const { city = '', page = '1', search = '', state = '' } = params
  const pageNumber = Number.parseInt(page, 10) || 1

  if (state && city && !search) {
    const location = await queryBranchCityBySlugs({
      citySlug: toBranchSlug(city),
      stateSlug: toBranchSlug(state),
    })

    if (location) {
      const cityPath = getBranchCityPath(location.state, location.city)
      permanentRedirect(pageNumber > 1 ? `${cityPath}/page/${pageNumber}/` : `${cityPath}/`)
    }
  }

  if (pageNumber > 1) {
    const query = new URLSearchParams()
    if (state) query.set('state', state)
    if (city) query.set('city', city)
    if (search) query.set('search', search)

    const suffix = query.size ? `?${query.toString()}` : ''
    permanentRedirect(`/branches/page/${pageNumber}/${suffix}`)
  }

  return <BranchDirectory {...params} />
}

const fallbackMetadata: Metadata = {
  title: 'Attica Gold Branches | Find Nearest Branch',
  description: 'Find active Attica Gold Company branches by state and city.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/branches', fallbackMetadata)
}
