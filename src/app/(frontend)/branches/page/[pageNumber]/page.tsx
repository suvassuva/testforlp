import type { Metadata } from 'next'

import { notFound, permanentRedirect } from 'next/navigation'

import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { BranchDirectory } from '../../BranchDirectory'

export const dynamic = 'force-dynamic'
export const revalidate = 0

type Args = {
  params: Promise<{
    pageNumber: string
  }>
  searchParams: Promise<{
    city?: string
    page?: string
    search?: string
    state?: string
  }>
}

export default async function BranchesPaginatedPage({ params, searchParams }: Args) {
  const { pageNumber } = await params
  const filters = await searchParams
  const page = Number.parseInt(pageNumber, 10)

  if (!Number.isInteger(page) || String(page) !== pageNumber || page < 1) {
    notFound()
  }

  if (page === 1) {
    const query = new URLSearchParams()
    if (filters.state) query.set('state', filters.state)
    if (filters.city) query.set('city', filters.city)
    if (filters.search) query.set('search', filters.search)

    const suffix = query.size ? `?${query.toString()}` : ''
    permanentRedirect(`/branches/${suffix}`)
  }

  return (
    <BranchDirectory
      {...filters}
      page={String(page)}
      paginationBasePath="/branches"
      seoPath={`/branches/page/${page}`}
    />
  )
}

export async function generateMetadata({ params }: Args): Promise<Metadata> {
  const { pageNumber } = await params
  const page = Number.parseInt(pageNumber, 10)

  if (!Number.isInteger(page) || String(page) !== pageNumber || page < 2) {
    return {}
  }

  return buildStaticSeoMetadata(`/branches/page/${page}`, {
    title: `Attica Gold Branches - Page ${page} | Find Nearest Branch`,
    description: `Browse page ${page} of active Attica Gold Company branches by state and city.`,
  })
}
