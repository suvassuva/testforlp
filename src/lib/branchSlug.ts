export function toBranchSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getBranchDetailPath(branch: {
  area: string
  branch_name: string | null
  state: string
}) {
  return `/branches/${toBranchSlug(branch.state)}/best-gold-buyers-in-${toBranchSlug(
    branch.branch_name || branch.area,
  )}`
}

export function getBranchCityPath(state: string, city: string) {
  return `/branches/${toBranchCityStateSlug(state)}/${toBranchSlug(city)}`
}

export function toBranchCityStateSlug(state: string) {
  const slug = toBranchSlug(state)
  const compactSlug = slug.replace(/-/g, '')

  // Historical imports used both "Tamil Nadu" and "Chennai" in the state
  // column. The public state landing page uses /branches/tamilnadu/.
  if (compactSlug === 'tamilnadu' || compactSlug === 'chennai') return 'tamilnadu'

  return slug
}
