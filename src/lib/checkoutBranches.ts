import { Pool } from 'pg'

const normalizedStateSql = `CASE WHEN lower(trim(state)) = 'chennai' THEN 'Tamil Nadu' ELSE trim(state) END`

export type CheckoutBranch = {
  address: string
  area: string
  branchId: string
  city: string
  id: number
  latitude: number | null
  longitude: number | null
  name: string
  phone: string
  pincode: string
  state: string
}

declare global {
  var atticaCheckoutBranchesPool: Pool | undefined
}

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }

  globalThis.atticaCheckoutBranchesPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
  })

  return globalThis.atticaCheckoutBranchesPool
}

export async function getCheckoutBranches(): Promise<CheckoutBranch[]> {
  try {
    const tableResult = await getPool().query<{ branches_table: string | null }>(
      `SELECT to_regclass('public.branches')::text AS branches_table`,
    )

    if (!tableResult.rows[0]?.branches_table) return []

    const result = await getPool().query<{
      address: string
      area: string
      branch_id: string
      city: string
      contact: string
      id: number
      latitude: number | null
      longitude: number | null
      name: string
      pincode: string
      state: string
    }>(
      `SELECT
         id,
         branch_id,
         COALESCE(NULLIF(branch_name, ''), area, branch_id) AS name,
         COALESCE(addressline, '') AS address,
         COALESCE(area, '') AS area,
         COALESCE(trim(city), '') AS city,
         ${normalizedStateSql} AS state,
         COALESCE(pincode, '') AS pincode,
         '+91 8880 300 300' AS contact,
         NULLIF(trim(latitude), '')::double precision AS latitude,
         NULLIF(trim(longitude), '')::double precision AS longitude
       FROM public.branches
       WHERE status = 1
       ORDER BY ${normalizedStateSql} ASC, trim(city) ASC, COALESCE(NULLIF(branch_name, ''), area, branch_id) ASC`,
    )

    return result.rows.map((branch) => ({
      address: branch.address,
      area: branch.area,
      branchId: branch.branch_id,
      city: branch.city,
      id: branch.id,
      latitude: branch.latitude,
      longitude: branch.longitude,
      name: branch.name,
      phone: branch.contact,
      pincode: branch.pincode,
      state: branch.state,
    }))
  } catch {
    return []
  }
}
