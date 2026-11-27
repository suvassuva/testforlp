import type { Metadata } from 'next'

import { notFound, permanentRedirect, redirect } from 'next/navigation'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import {
  BranchDetailPage,
  getBranchMetadata,
  queryBranchByStateAndBuyerSlug,
} from '../../branchDetail'
import {
  BranchDirectory,
  queryBranchCityBySlugs,
} from '../../BranchDirectory'
import { getBranchCityPath, toBranchSlug } from '@/lib/branchSlug'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type Args = {
  params: Promise<{
    branchSlug: string
    state: string
  }>
  searchParams: Promise<{
    adgroupid?: string
    contact?: string
    gclid?: string
    keyword?: string
    page?: string
    search?: string
    utm_campaign?: string
    utm_source?: string
    utm_term?: string
  }>
}

export default async function BranchStateDetailPage({
  params: paramsPromise,
  searchParams,
}: Args) {
  const { branchSlug, state } = await paramsPromise
  const {
    adgroupid = '',
    contact = '',
    gclid = '',
    keyword = '',
    page = '1',
    search = '',
    utm_campaign = '',
    utm_source = '',
    utm_term = '',
  } = await searchParams
  const branch = await queryBranchByStateAndBuyerSlug({
    branchSlug: decodeURIComponent(branchSlug),
    state: decodeURIComponent(state),
  })

  if (!branch) {
    const city = await queryBranchCityBySlugs({
      citySlug: decodeURIComponent(branchSlug),
      stateSlug: decodeURIComponent(state),
    })

    if (!city) notFound()

    const cityPath = getBranchCityPath(city.state, city.city)
    const requestedPage = Number.parseInt(page, 10)
    const requestedCityPath = `/branches/${toBranchSlug(decodeURIComponent(state))}/${toBranchSlug(
      decodeURIComponent(branchSlug),
    )}`
    const query = search ? `?${new URLSearchParams({ search }).toString()}` : ''

    if (requestedCityPath !== cityPath) {
      const pagePath =
        Number.isFinite(requestedPage) && requestedPage > 1
          ? `${cityPath}/page/${requestedPage}`
          : cityPath
      permanentRedirect(`${pagePath}/${query}`)
    }

    // Legacy ?page=N links now live at /branches/<state>/<city>/page/N/.
    if (Number.isFinite(requestedPage) && requestedPage > 1) {
      redirect(`${cityPath}/page/${requestedPage}/${query}`)
    }

    return (
      <BranchDirectory
        city={city.city}
        page="1"
        search={search}
        seoPath={cityPath}
        state={city.state}
      />
    )
  }

  return (
    <>
      <StaticSeoScripts path={`/branches/${decodeURIComponent(state)}/${decodeURIComponent(branchSlug)}`} />
      <BranchDetailPage
        branch={branch}
        contactStatus={contact}
        tracking={{ adgroupid, gclid, keyword, utm_campaign, utm_source, utm_term }}
      />
    </>
  )
}

export async function generateMetadata({
  params: paramsPromise,
  searchParams,
}: Args): Promise<Metadata> {
  const { branchSlug, state } = await paramsPromise
  const branch = await queryBranchByStateAndBuyerSlug({
    branchSlug: decodeURIComponent(branchSlug),
    state: decodeURIComponent(state),
  })

  if (!branch) {
    const city = await queryBranchCityBySlugs({
      citySlug: decodeURIComponent(branchSlug),
      stateSlug: decodeURIComponent(state),
    })

    if (!city) return {}

    const { page = '1' } = await searchParams
    const cityPath = getBranchCityPath(city.state, city.city)
    const pageNumber = Number.parseInt(page, 10)
    const canonicalPath =
      Number.isFinite(pageNumber) && pageNumber > 1
        ? `${cityPath}/page/${pageNumber}`
        : cityPath

    return buildStaticSeoMetadata(canonicalPath, {
      description: `Find Attica Gold Company branches in ${city.city}, ${city.state}, for transparent gold valuation, German XRF purity testing and instant payment.`,
      title: `Gold Buyers in ${city.city}, ${city.state} | Attica Branches`,
    })
  }

  return buildStaticSeoMetadata(
    `/branches/${decodeURIComponent(state)}/${decodeURIComponent(branchSlug)}`,
    getBranchMetadata(branch),
  )
}
