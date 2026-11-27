import type { Metadata } from 'next'

import { notFound, permanentRedirect } from 'next/navigation'

import { getBranchCityPath, toBranchSlug } from '@/lib/branchSlug'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import {
  BranchDirectory,
  queryBranchCityBySlugs,
} from '../../../../BranchDirectory'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type Args = {
  params: Promise<{
    branchSlug: string
    pageNumber: string
    state: string
  }>
  searchParams: Promise<{
    search?: string
  }>
}

export default async function BranchCityPaginatedPage({
  params: paramsPromise,
  searchParams,
}: Args) {
  const { branchSlug, pageNumber, state } = await paramsPromise
  const { search = '' } = await searchParams
  const page = Number.parseInt(pageNumber, 10)

  // Page 1 lives at the bare city path; anything non-numeric is not a page.
  if (!Number.isInteger(page) || String(page) !== pageNumber || page < 2) {
    notFound()
  }

  const city = await queryBranchCityBySlugs({
    citySlug: decodeURIComponent(branchSlug),
    stateSlug: decodeURIComponent(state),
  })

  if (!city) notFound()

  const cityPath = getBranchCityPath(city.state, city.city)
  const requestedCityPath = `/branches/${toBranchSlug(decodeURIComponent(state))}/${toBranchSlug(
    decodeURIComponent(branchSlug),
  )}`

  if (requestedCityPath !== cityPath) {
    const query = search ? `?${new URLSearchParams({ search }).toString()}` : ''
    permanentRedirect(`${cityPath}/page/${page}/${query}`)
  }

  return (
    <BranchDirectory
      city={city.city}
      page={String(page)}
      search={search}
      seoPath={cityPath}
      state={city.state}
    />
  )
}

export async function generateMetadata({
  params: paramsPromise,
}: Args): Promise<Metadata> {
  const { branchSlug, pageNumber, state } = await paramsPromise
  const page = Number.parseInt(pageNumber, 10)

  if (!Number.isInteger(page) || String(page) !== pageNumber || page < 2) {
    return {}
  }

  const city = await queryBranchCityBySlugs({
    citySlug: decodeURIComponent(branchSlug),
    stateSlug: decodeURIComponent(state),
  })

  if (!city) return {}

  const cityPath = getBranchCityPath(city.state, city.city)

  return buildStaticSeoMetadata(`${cityPath}/page/${page}`, {
    description: `Find Attica Gold Company branches in ${city.city}, ${city.state}, for transparent gold valuation, German XRF purity testing and instant payment.`,
    title: `Gold Buyers in ${city.city}, ${city.state} | Attica Branches`,
  })
}
