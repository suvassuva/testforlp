import type { Metadata } from 'next'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'

import { ArrowRight, Clock, MapPin, Navigation, Search } from 'lucide-react'
import Image from 'next/image'
import { Pool } from 'pg'

import { getBranchDetailHref } from '../branches/branchDetail'
import { NearbyBranchMap, type NearbyMapBranch } from './NearbyBranchMap'
import { UseLocationButton } from './UseLocationButton'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const maxNearbyResults = 10
const nearbyRadiusKm = 120
const normalizedStateSql = `CASE WHEN lower(trim(state)) = 'chennai' THEN 'Tamil Nadu' ELSE trim(state) END`

type SearchParams = Promise<{
  lat?: string
  lng?: string
  search?: string
}>

type NearbyBranch = {
  id: number
  branch_id: string
  branch_name: string
  addressline: string
  area: string
  city: string
  state: string
  pincode: string
  timings: string | null
  latitude: number
  longitude: number
  url: string | null
  distance_km: number | null
}

export const dynamic = 'force-dynamic'

export default async function NearbyPage({ searchParams }: { searchParams: SearchParams }) {
  const { lat = '', lng = '', search = '' } = await searchParams
  const query = search.trim()
  const requestedPoint = parsePoint(lat, lng)
  const origin = requestedPoint || (query ? await getOriginFromSearch(query) : null)
  const branches = await getNearbyBranches({ origin, query })
  const hasInput = Boolean(query || requestedPoint)
  const mapBranches = branches.filter(
    (branch) => Number.isFinite(branch.latitude) && Number.isFinite(branch.longitude),
  )
  const mappedBranches = mapBranches.map((branch, index) => toMapBranch(branch, index))

  return (
    <main className="min-h-screen bg-[#f6eddf] pb-16 pt-28 text-[#2b211d]">
      <StaticSeoScripts path="/nearby" />
      <section className="container max-w-6xl">
        <div className="grid gap-8 rounded-lg border border-[#ecd9b7] bg-[#fff8ed] p-6 shadow-[0_18px_50px_rgba(74,43,20,0.12)] md:grid-cols-[1fr_360px] md:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-4">
              <Image
                alt="Attica Gold Company"
                className="rounded-md bg-white p-3 shadow-sm"
                height={57}
                src="/attica_logo.png"
                width={180}
              />
              <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#99131b]">
                <MapPin className="h-4 w-4 text-[#d7a22c]" />
                Branch Locator
              </p>
            </div>

            <h1 className="mt-7 max-w-3xl text-4xl font-extrabold leading-tight text-[#760911] md:text-5xl">
              Find your nearest Attica branch
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#6f6258]">
              Search by area, city, pincode, landmark, or use your current location to find active
              Attica Gold Company branches from the branch database.
            </p>

            <form className="mt-7 grid gap-3 rounded-lg border border-[#ead7c6] bg-white p-3 shadow-sm sm:grid-cols-[1fr_auto_auto]">
              <label className="flex h-12 items-center gap-3 rounded-md px-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#aa151d] text-white">
                  <Navigation className="h-4 w-4" />
                </span>
                <input
                  className="h-full min-w-0 flex-1 bg-transparent text-sm font-semibold text-[#332823] outline-none placeholder:text-[#9b9088]"
                  defaultValue={query}
                  name="search"
                  placeholder="Search area, city, pincode, or branch"
                  type="search"
                />
              </label>
              <button
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-[#efbd3a] px-5 text-sm font-extrabold text-[#5d070d] transition hover:bg-[#e0aa22]"
                type="submit"
              >
                <Search className="h-4 w-4" />
                Find Nearby Branch
              </button>
              <UseLocationButton />
            </form>
          </div>

          <aside className="relative overflow-hidden rounded-lg bg-[#9d231e] p-7 text-white shadow-sm">
            <div className="absolute -right-20 top-10 h-64 w-64 rotate-12 border-[18px] border-white/10" />
            <strong className="relative block text-6xl leading-none">{branches.length}</strong>
            <p className="relative mt-3 text-sm font-bold text-[#f8d786]">branches shown nearby</p>
            <p className="relative mt-10 text-sm leading-6 text-red-50">
              {origin
                ? `Results are ranked by distance within a ${nearbyRadiusKm} km radius.`
                : hasInput
                  ? 'Results match your search text from active branch records.'
                  : 'Enter a location or use current location to load branch results.'}
            </p>
          </aside>
        </div>

        <section className="mt-7 overflow-hidden rounded-lg border border-[#eadfd2] bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-[#eadfd2] px-5 py-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-extrabold text-[#760911]">Nearest Branches</h2>
              <p className="text-sm text-[#7f746c]">
                {hasInput
                  ? 'Active branches from the branches table'
                  : 'Search to load branch results'}
              </p>
            </div>
            <span className="text-sm font-bold text-[#7f746c]">{branches.length} found</span>
          </div>

          {branches.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left text-sm">
                <thead className="bg-[#fff7ea] text-xs uppercase tracking-[0.08em] text-[#6d1117]">
                  <tr>
                    <th className="px-4 py-3">S No</th>
                    <th className="px-4 py-3">Branch</th>
                    <th className="px-4 py-3">Address</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Timings</th>
                    <th className="px-4 py-3">State</th>
                    <th className="px-4 py-3">Distance</th>
                    <th className="px-4 py-3">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0e5da]">
                  {branches.map((branch, index) => (
                    <tr className="align-top transition hover:bg-[#fffaf2]" key={branch.id}>
                      <td className="px-4 py-4 font-bold text-[#7a6f66]">{index + 1}</td>
                      <td className="px-4 py-4">
                        <a
                          className="font-extrabold text-[#9f1119] hover:underline"
                          href={getBranchDetailHref(branch)}
                        >
                          {branch.branch_name || branch.area}
                        </a>
                        <div className="mt-1 text-xs font-semibold text-[#93877d]">
                          {branch.branch_id}
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-4 leading-6 text-[#5f554e]">
                        {branch.addressline}
                      </td>
                      <td className="px-4 py-4 font-semibold text-[#443832]">{branch.area}</td>
                      <td className="px-4 py-4">{branch.city}</td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[#5f554e]">
                          <Clock className="h-3.5 w-3.5 text-[#bf8a20]" />
                          {branch.timings || '9:30 AM - 6:30 PM'}
                        </span>
                      </td>
                      <td className="px-4 py-4">{branch.state}</td>
                      <td className="px-4 py-4 font-bold text-[#7d1117]">
                        {branch.distance_km === null ? '-' : `${branch.distance_km.toFixed(1)} km`}
                      </td>
                      <td className="px-4 py-4">
                        <a
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#9f1119] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#790b11]"
                          href={getDirectionsHref(branch)}
                          rel="noreferrer"
                          target="_blank"
                        >
                          Directions
                          <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex min-h-36 flex-col items-center justify-center px-6 py-12 text-center text-[#8b8179]">
              <Search className="h-9 w-9 text-[#d8a72f]" />
              <p className="mt-4 text-sm font-semibold">
                {hasInput
                  ? 'No active branches matched this location. Try a nearby city or area.'
                  : 'Enter a location above to see branch details here.'}
              </p>
            </div>
          )}
        </section>

        <section className="mt-7 overflow-hidden rounded-lg border border-[#eadfd2] bg-white shadow-sm">
          <div className="border-b border-[#eadfd2] px-5 py-4">
            <h2 className="text-xl font-extrabold text-[#760911]">Branch Map</h2>
            <p className="text-sm text-[#7f746c]">
              Nearby branch markers from active branch coordinates
            </p>
          </div>
          {mappedBranches.length > 0 || origin ? (
            <NearbyBranchMap branches={mappedBranches} searchPoint={origin} />
          ) : (
            <div className="flex h-[430px] flex-col items-center justify-center bg-[#fff5e5] text-center text-sm font-semibold text-[#8b8179]">
              <MapPin className="h-10 w-10 fill-[#a71119] text-[#a71119]" />
              <p className="mt-3">Search a location to reveal nearby Attica branches on the map.</p>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

async function getNearbyBranches({ origin, query }: { origin: Point | null; query: string }) {
  if (!origin && !query) {
    return []
  }

  const values: Array<number | string> = []
  const filters = [
    'status = 1',
    "NULLIF(trim(latitude), '') IS NOT NULL",
    "NULLIF(trim(longitude), '') IS NOT NULL",
  ]
  let distanceSelect = 'NULL::double precision AS distance_km'
  let orderBy = `${normalizedStateSql} ASC, trim(city) ASC, COALESCE(NULLIF(branch_name, ''), area) ASC`

  if (query && !origin) {
    values.push(`%${query}%`)
    filters.push(`(
      branch_id ILIKE $${values.length}
      OR branch_name ILIKE $${values.length}
      OR addressline ILIKE $${values.length}
      OR area ILIKE $${values.length}
      OR city ILIKE $${values.length}
      OR state ILIKE $${values.length}
      OR pincode ILIKE $${values.length}
    )`)
  }

  if (origin) {
    values.push(origin.lat, origin.lng)
    const latPlaceholder = `$${values.length - 1}`
    const lngPlaceholder = `$${values.length}`
    distanceSelect = `(
      6371 * acos(
        least(1, greatest(-1,
          cos(radians(${latPlaceholder}))
          * cos(radians(NULLIF(trim(latitude), '')::double precision))
          * cos(radians(NULLIF(trim(longitude), '')::double precision) - radians(${lngPlaceholder}))
          + sin(radians(${latPlaceholder}))
          * sin(radians(NULLIF(trim(latitude), '')::double precision))
        ))
      )
    ) AS distance_km`
    filters.push(`(
      6371 * acos(
        least(1, greatest(-1,
          cos(radians(${latPlaceholder}))
          * cos(radians(NULLIF(trim(latitude), '')::double precision))
          * cos(radians(NULLIF(trim(longitude), '')::double precision) - radians(${lngPlaceholder}))
          + sin(radians(${latPlaceholder}))
          * sin(radians(NULLIF(trim(latitude), '')::double precision))
        ))
      )
    ) <= ${nearbyRadiusKm}`)
    orderBy = "distance_km ASC, COALESCE(NULLIF(branch_name, ''), area) ASC"
  }

  values.push(maxNearbyResults)

  const result = await pool.query<NearbyBranch>(
    `SELECT
       id,
       branch_id,
       COALESCE(branch_name, '') AS branch_name,
       addressline,
       area,
       trim(city) AS city,
       ${normalizedStateSql} AS state,
       pincode,
       timings,
       NULLIF(trim(latitude), '')::double precision AS latitude,
       NULLIF(trim(longitude), '')::double precision AS longitude,
       url,
       ${distanceSelect}
     FROM branches
     WHERE ${filters.join(' AND ')}
     ORDER BY ${orderBy}
     LIMIT $${values.length}`,
    values,
  )

  return result.rows
}

async function getOriginFromSearch(query: string): Promise<Point | null> {
  const values = [`%${query}%`]
  const result = await pool.query<Point>(
    `SELECT
       avg(NULLIF(trim(latitude), '')::double precision) AS lat,
       avg(NULLIF(trim(longitude), '')::double precision) AS lng
     FROM branches
     WHERE status = 1
       AND NULLIF(trim(latitude), '') IS NOT NULL
       AND NULLIF(trim(longitude), '') IS NOT NULL
       AND (
         branch_name ILIKE $1
         OR area ILIKE $1
         OR city ILIKE $1
         OR state ILIKE $1
         OR pincode ILIKE $1
       )`,
    values,
  )

  const point = result.rows[0]

  if (
    !point ||
    point.lat === null ||
    point.lng === null ||
    !Number.isFinite(Number(point.lat)) ||
    !Number.isFinite(Number(point.lng))
  ) {
    return null
  }

  return {
    lat: Number(point.lat),
    lng: Number(point.lng),
  }
}

type Point = {
  lat: number
  lng: number
}

function parsePoint(lat: string, lng: string): Point | null {
  if (!lat.trim() || !lng.trim()) {
    return null
  }

  const parsedLat = Number(lat)
  const parsedLng = Number(lng)

  if (
    !Number.isFinite(parsedLat) ||
    !Number.isFinite(parsedLng) ||
    Math.abs(parsedLat) > 90 ||
    Math.abs(parsedLng) > 180
  ) {
    return null
  }

  return {
    lat: parsedLat,
    lng: parsedLng,
  }
}

function getDirectionsHref(branch: NearbyBranch) {
  const url = branch.url?.trim()

  if (url) {
    return /^https?:\/\//i.test(url) ? url : `https://${url}`
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${branch.latitude},${branch.longitude}`,
  )}`
}

function toMapBranch(branch: NearbyBranch, index: number): NearbyMapBranch {
  return {
    address: branch.addressline,
    branchId: branch.branch_id,
    city: branch.city,
    directionsHref: getDirectionsHref(branch),
    latitude: branch.latitude,
    longitude: branch.longitude,
    name: branch.branch_name || branch.area,
    number: index + 1,
    state: branch.state,
  }
}

const fallbackMetadata: Metadata = {
  title: 'Nearby Attica Gold Branches | Branch Locator',
  description:
    'Find nearby Attica Gold Company branches using active branch data, area search, and branch coordinates.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/nearby', fallbackMetadata)
}
