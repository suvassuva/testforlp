import { Pool } from 'pg'

import { getBranchCityPath, getBranchDetailPath } from '@/lib/branchSlug'

export type BranchSitemapSource = {
  area: string
  branch_name: string | null
  city: string
  state: string
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

// The branch directory treats a `Chennai` state value as Tamil Nadu, so the
// city page lives at /branches/tamil-nadu/chennai. Normalize the city path here
// too, otherwise the sitemap emits a /branches/chennai/chennai URL that 404s.
// The detail route still matches on the raw state slug, so it is left as-is.
function normalizeCityPathState(state: string) {
  return state.trim().toLowerCase() === 'chennai' ? 'Tamil Nadu' : state
}

export function buildBranchSitemapPaths(branches: BranchSitemapSource[]) {
  const seen = new Set<string>()

  return branches.flatMap((branch) => {
    const paths = [
      getBranchCityPath(normalizeCityPathState(branch.state), branch.city),
      getBranchDetailPath(branch),
    ]

    return paths.filter((path) => {
      if (seen.has(path)) return false
      seen.add(path)
      return true
    })
  })
}

export async function getActiveBranchSitemapPaths() {
  const result = await pool.query<BranchSitemapSource>(
    `SELECT
       trim(area) AS area,
       NULLIF(trim(branch_name), '') AS branch_name,
       trim(city) AS city,
       trim(state) AS state
     FROM branches
     WHERE status = 1
       AND state IS NOT NULL
       AND trim(state) <> ''
       AND city IS NOT NULL
       AND trim(city) <> ''
       AND COALESCE(NULLIF(trim(branch_name), ''), NULLIF(trim(area), '')) IS NOT NULL
     ORDER BY lower(trim(state)) ASC,
       lower(COALESCE(NULLIF(trim(branch_name), ''), trim(area))) ASC,
       id ASC`,
  )

  return buildBranchSitemapPaths(result.rows)
}
