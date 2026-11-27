import Image from 'next/image'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'

import { ArrowRight, Building2, MapPin } from 'lucide-react'
import { Pool } from 'pg'
import { BranchFilters } from './BranchFilters'
import { getBranchStoreImageSrc } from './BranchDetailView'
import { getBranchDetailHref, getBranchImageUrl } from './branchDetail'
import { cache } from 'react'

const pageSize = 9

type Branch = {
  id: number
  branch_id: string
  addressline: string
  area: string
  city: string
  state: string
  pincode: string
  branch_name: string | null
  timings: string | null
  latitude: string | null
  longitude: string | null
  url: string | null
  image: string
}

export type BranchDirectoryProps = {
  city?: string
  page?: string
  paginationBasePath?: string
  search?: string
  seoPath?: string
  state?: string
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const normalizedStateSql = `CASE WHEN lower(trim(state)) = 'chennai' THEN 'Tamil Nadu' ELSE trim(state) END`
const branchDisplayNameSql = `COALESCE(NULLIF(trim(branch_name), ''), NULLIF(trim(area), ''), '')`

export async function BranchDirectory({
  city = '',
  page = '1',
  paginationBasePath,
  search = '',
  seoPath = '/branches',
  state = '',
}: BranchDirectoryProps) {
  const selectedState = normalizeState(state.trim())
  const selectedCity = city.trim()
  const selectedSearch = search.trim()
  const currentPage = Math.max(Number.parseInt(page, 10) || 1, 1)

  const [states, stateCities, branchResult] = await Promise.all([
    getActiveStates(),
    getActiveStateCities(),
    getActiveBranches({
      city: selectedCity,
      page: currentPage,
      search: selectedSearch,
      state: selectedState,
    }),
  ])
  const { branches, total } = branchResult
  const totalPages = Math.max(Math.ceil(total / pageSize), 1)
  const pageStart = total === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const pageEnd = Math.min(currentPage * pageSize, total)

  return (
    <main className="bg-white text-[#27211f]">
      <StaticSeoScripts path={seoPath} />
      <section className="relative overflow-hidden bg-[#b71920] pt-36 text-white">
        <div className="absolute -right-24 top-16 h-72 w-72 rounded-full border-[44px] border-white/10" />
        <div className="absolute bottom-[-160px] left-[-120px] h-96 w-96 rounded-full bg-[#8e0b10]/45" />
        <div className="container relative pb-16">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffd17b]">
              Find an Attica branch
            </p>
            <h1 className="mt-4 font-[family-name:var(--font-cormorant-garamond)] text-5xl font-semibold leading-[0.95] text-white md:text-6xl">
              Visit Your Nearest Gold Buying Branch
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-red-100">
              Browse active Attica Gold Company branches and filter by state and city.
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-[#f4e6d9] bg-[#fffaf5] py-6">
        <BranchFilters
          selectedCity={selectedCity}
          selectedState={selectedState}
          stateCities={stateCities}
          states={states}
        />
      </section>

      <section className="container py-12">
        <div className="mb-7 flex flex-col justify-between gap-3 border-b border-neutral-200 pb-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c47a20]">
              {total} active branches
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">Branch Locations</h2>
          </div>
          <p className="max-w-xl text-sm leading-6 text-neutral-500">
            Showing {pageStart}-{pageEnd} of {total} branches
            {selectedSearch ? ` matching “${selectedSearch}”` : ''}. Use the filters to narrow the
            list.
          </p>
        </div>

        {branches.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {branches.map((branch) => (
              <article
                className="flex min-h-[260px] flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                key={branch.id}
              >
                <a
                  className="relative block aspect-[16/9] overflow-hidden bg-[#e5ad42]"
                  href={getBranchDetailHref(branch)}
                  aria-label={`View ${branch.branch_name || branch.area} branch`}
                >
                  <Image
                    alt={`Attica Gold Company ${branch.branch_name || branch.area}`}
                    className="object-cover transition duration-300 hover:scale-[1.03]"
                    fill
                    sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"
                    src={branch.image}
                    unoptimized
                  />
                </a>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="mt-1 text-xl font-bold text-[#b71920]">
                          {branch.branch_name || branch.area}
                        </h3>
                      </div>
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fff3e6] text-[#c5661b]">
                        <Building2 className="h-5 w-5" />
                      </div>
                    </div>

                    <p className="mt-4 flex gap-2 text-sm leading-6 text-neutral-600">
                      <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#b71920]" />
                      <span>
                        {branch.addressline}, {branch.area}, {branch.city}, {branch.state} -{' '}
                        {branch.pincode}
                      </span>
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-[#fff3e6] px-3 py-1 font-semibold text-[#9e1419]">
                        {branch.city}
                      </span>
                      <span className="rounded-full bg-neutral-100 px-3 py-1 font-semibold text-neutral-600">
                        {branch.timings || '9:30 AM - 6:30 PM'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex gap-3">
                    <a
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#b71920] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#941014]"
                      href={getBranchDetailHref(branch)}
                    >
                      Read More
                      <ArrowRight className="h-4 w-4" />
                    </a>
                    {getBranchMapHref(branch) ? (
                      <a
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-neutral-200 px-4 py-3 text-sm font-bold text-[#9e1419] transition hover:bg-[#fff3e6]"
                        href={getBranchMapHref(branch)}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Map
                        <ArrowRight className="h-4 w-4" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#dfb786] bg-[#fffaf5] p-10 text-center">
            <h3 className="text-xl font-bold text-[#b71920]">No active branches found</h3>
            <p className="mt-2 text-sm text-neutral-500">Try another state or city filter.</p>
          </div>
        )}

        {totalPages > 1 ? (
          <Pagination
            basePath={paginationBasePath || seoPath}
            city={selectedCity}
            currentPage={currentPage}
            search={selectedSearch}
            state={selectedState}
            totalPages={totalPages}
          />
        ) : null}
      </section>
    </main>
  )
}

async function getActiveStates() {
  const result = await pool.query<{ state: string }>(
    `SELECT DISTINCT ${normalizedStateSql} AS state
     FROM branches
     WHERE status = 1 AND state IS NOT NULL AND trim(state) <> ''
     ORDER BY state ASC`,
  )

  return result.rows.map((row) => row.state)
}

async function getActiveStateCities() {
  const result = await pool.query<{ city: string; state: string }>(
    `SELECT DISTINCT ${normalizedStateSql} AS state, trim(city) AS city
     FROM branches
     WHERE status = 1
       AND state IS NOT NULL
       AND trim(state) <> ''
       AND city IS NOT NULL
       AND trim(city) <> ''
     ORDER BY state ASC, city ASC`,
  )

  return result.rows.reduce<Record<string, string[]>>((stateCities, row) => {
    stateCities[row.state] = stateCities[row.state] || []
    if (!stateCities[row.state].includes(row.city)) {
      stateCities[row.state].push(row.city)
    }

    return stateCities
  }, {})
}

export const queryBranchCityBySlugs = cache(
  async ({ citySlug, stateSlug }: { citySlug: string; stateSlug: string }) => {
    const result = await pool.query<{ city: string; state: string }>(
      `SELECT DISTINCT ${normalizedStateSql} AS state, trim(city) AS city
       FROM branches
       WHERE status = 1
         AND replace(
           trim(both '-' from lower(regexp_replace(${normalizedStateSql}, '[^a-zA-Z0-9]+', '-', 'g'))),
           '-',
           ''
         ) = replace($1, '-', '')
         AND trim(both '-' from lower(regexp_replace(trim(city), '[^a-zA-Z0-9]+', '-', 'g'))) = $2
       LIMIT 1`,
      [stateSlug, citySlug],
    )

    return result.rows[0] || null
  },
)

export const queryBranchCityBySlug = cache(async (citySlug: string) => {
  const result = await pool.query<{ city: string; state: string }>(
    `SELECT DISTINCT ${normalizedStateSql} AS state, trim(city) AS city
     FROM branches
     WHERE status = 1
       AND trim(both '-' from lower(regexp_replace(trim(city), '[^a-zA-Z0-9]+', '-', 'g'))) = $1
     ORDER BY state ASC, city ASC
     LIMIT 1`,
    [citySlug],
  )

  return result.rows[0] || null
})

async function getActiveBranches({
  city,
  page,
  search,
  state,
}: {
  city: string
  page: number
  search: string
  state: string
}) {
  const values: Array<number | string> = []
  const filters = ['status = 1']

  if (state) {
    values.push(state)
    filters.push(`${normalizedStateSql} = $${values.length}`)
  }

  if (city) {
    values.push(city)
    filters.push(`trim(city) = $${values.length}`)
  }

  if (search) {
    values.push(`%${search}%`)
    filters.push(
      `(city ILIKE $${values.length} OR area ILIKE $${values.length} OR addressline ILIKE $${values.length})`,
    )
  }

  const countResult = await pool.query<{ total: string }>(
    `SELECT COUNT(*)::text AS total
     FROM branches
     WHERE ${filters.join(' AND ')}`,
    values,
  )

  values.push(pageSize)
  const limitPlaceholder = `$${values.length}`
  values.push((page - 1) * pageSize)
  const offsetPlaceholder = `$${values.length}`

  const result = await pool.query<Branch>(
    `SELECT id, COALESCE(branch_id, '') AS branch_id,
       COALESCE(image, lower(trim(branch_id::text)) || '.webp') AS image,
       addressline, area, trim(city) AS city, ${normalizedStateSql} AS state, pincode, branch_name, timings, latitude, longitude, url
     FROM branches
     WHERE ${filters.join(' AND ')}
     ORDER BY
       CASE WHEN ${branchDisplayNameSql} ~ '^[[:space:]]*[0-9]' THEN 1 ELSE 0 END ASC,
       lower(trim(regexp_replace(${branchDisplayNameSql}, '[0-9]+', '', 'g'))) ASC,
       CASE
         WHEN ${branchDisplayNameSql} ~ '[0-9]'
           THEN substring(${branchDisplayNameSql} FROM '[0-9]+')::integer
         ELSE NULL
       END ASC NULLS FIRST,
       lower(${branchDisplayNameSql}) ASC,
       id ASC
     LIMIT ${limitPlaceholder}
     OFFSET ${offsetPlaceholder}`,
    values,
  )

  const branches = await Promise.all(
    result.rows.map(async (branch) => ({
      ...branch,
      image:
        (await getBranchImageUrl(branch.branch_id, branch.image)) || getBranchStoreImageSrc(branch.state),
    })),
  )

  return {
    branches,
    total: Number.parseInt(countResult.rows[0]?.total || '0', 10),
  }
}

function normalizeState(state: string) {
  return state.toLowerCase() === 'chennai' ? 'Tamil Nadu' : state
}

function getBranchMapHref(branch: Branch) {
  const url = branch.url?.trim()

  if (url) {
    return /^https?:\/\//i.test(url) ? url : `https://${url}`
  }

  if (!branch.latitude || !branch.longitude) {
    return ''
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${branch.latitude},${branch.longitude}`,
  )}`
}

function Pagination({
  basePath,
  city,
  currentPage,
  search,
  state,
  totalPages,
}: {
  basePath: string
  city: string
  currentPage: number
  search: string
  state: string
  totalPages: number
}) {
  const pages = getPaginationItems(currentPage, totalPages)

  return (
    <nav
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
      aria-label="Branches pagination"
    >
      <PaginationLink
        basePath={basePath}
        city={city}
        disabled={currentPage <= 1}
        label="Previous"
        page={currentPage - 1}
        search={search}
        state={state}
      />
      {pages.map((page, index) =>
        page === 'ellipsis' ? (
          <span
            className="inline-flex h-10 min-w-10 items-center justify-center px-2 text-sm font-bold text-neutral-400"
            key={`ellipsis-${index}`}
          >
            ...
          </span>
        ) : (
          <PaginationLink
            basePath={basePath}
            city={city}
            current={page === currentPage}
            key={page}
            label={String(page)}
            page={page}
            search={search}
            state={state}
          />
        ),
      )}
      <PaginationLink
        basePath={basePath}
        city={city}
        disabled={currentPage >= totalPages}
        label="Next"
        page={currentPage + 1}
        search={search}
        state={state}
      />
    </nav>
  )
}

function getPaginationItems(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 'ellipsis', totalPages]
  }

  if (currentPage >= totalPages - 3) {
    return [1, 'ellipsis', totalPages - 3, totalPages - 2, totalPages - 1, totalPages]
  }

  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages]
}

function PaginationLink({
  basePath,
  city,
  current = false,
  disabled = false,
  label,
  page,
  search,
  state,
}: {
  basePath: string
  city: string
  current?: boolean
  disabled?: boolean
  label: string
  page: number
  search: string
  state: string
}) {
  const href = getBranchPageHref({ basePath, city, page, search, state })
  const className = current
    ? 'inline-flex h-10 min-w-10 items-center justify-center rounded-lg bg-[#b71920] px-3 text-sm font-bold text-white'
    : disabled
      ? 'inline-flex h-10 min-w-10 pointer-events-none items-center justify-center rounded-lg border border-neutral-200 px-3 text-sm font-bold text-neutral-300'
      : 'inline-flex h-10 min-w-10 items-center justify-center rounded-lg border border-neutral-200 bg-white px-3 text-sm font-bold text-[#9e1419] transition hover:bg-[#fff3e6]'

  return (
    <a aria-current={current ? 'page' : undefined} className={className} href={href}>
      {label}
    </a>
  )
}

function getBranchPageHref({
  basePath,
  city,
  page,
  search,
  state,
}: {
  basePath: string
  city: string
  page: number
  search: string
  state: string
}) {
  // The main branch directory uses path-based pagination while retaining any
  // active filters in the query string.
  if (basePath === '/branches') {
    const params = new URLSearchParams()

    if (state) params.set('state', state)
    if (city) params.set('city', city)
    if (search) params.set('search', search)

    const query = params.toString()
    const path = page > 1 ? `${basePath}/page/${page}/` : `${basePath}/`

    return query ? `${path}?${query}` : path
  }

  // Homepage city cards use /branches/<city>. Keep pagination on that clean
  // city URL instead of treating the city as a state path segment.
  if (/^\/branches\/[^/]+$/.test(basePath)) {
    const params = new URLSearchParams()

    if (search) params.set('search', search)
    if (page > 1) params.set('page', String(page))

    const query = params.toString()
    return query ? `${basePath}?${query}` : basePath
  }

  // Canonical city pages paginate through path segments:
  // /branches/<state>/<city>/          -> page 1
  // /branches/<state>/<city>/page/<n>/ -> page n
  const path = page > 1 ? `${basePath}/page/${page}/` : `${basePath}/`
  const query = search ? `?${new URLSearchParams({ search }).toString()}` : ''

  return `${path}${query}`
}
