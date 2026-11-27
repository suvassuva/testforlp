export const adminRoles = ['super_admin', 'custom'] as const

export type AdminRole = (typeof adminRoles)[number]

export const adminPermissionItems = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'users', label: 'Users' },
  { key: 'admins', label: 'Admins' },
  { key: 'orders_pending', label: 'Orders - Pending' },
  { key: 'orders_delivered', label: 'Orders - Delivered' },
  { key: 'orders_rejected', label: 'Orders - Rejected' },
  { key: 'goldcategories_index', label: 'Gold Categories - All' },
  { key: 'goldcategories_add', label: 'Gold Categories - Add' },
  { key: 'goldcategories_edit', label: 'Gold Categories - Edit' },
  { key: 'goldcategories_delete', label: 'Gold Categories - Delete' },
  { key: 'product_index', label: 'Product - List' },
  { key: 'product_create', label: 'Product - Add' },
  { key: 'product_edit', label: 'Product - Edit' },
  { key: 'product_delete', label: 'Product - Delete' },
  { key: 'product_status', label: 'Product - Active/Inactive' },
  { key: 'rates_buying', label: 'Rates - Buying' },
  { key: 'rates_selling', label: 'Rates - Selling' },
  { key: 'blogs', label: 'Blog Posts' },
  { key: 'faqs', label: 'FAQ Library' },
  { key: 'seo', label: 'SEO' },
  { key: 'blog_migration', label: 'Blog Migration' },
  { key: 'branches_index', label: 'Branches - All' },
  { key: 'branches_add', label: 'Branches - Add' },
  { key: 'branches_edit', label: 'Branches - Edit' },
  { key: 'branches_delete', label: 'Branches - Delete' },
  { key: 'branches_status', label: 'Branches - Active/Inactive' },
  { key: 'forms_filter', label: 'Forms - Filter' },
  { key: 'forms_branch', label: 'Forms - Branch' },
  { key: 'forms_contact', label: 'Forms - Contacts' },
  { key: 'forms_home', label: 'Forms - Home Page' },
  { key: 'forms_landing', label: 'Forms - Landing Page' },
  { key: 'forms_ads', label: 'Forms - Ads Page' },
  { key: 'forms_blog', label: 'Forms - Blog Page' },
  { key: 'forms_service', label: 'Forms - Service Page' },
  { key: 'forms_sell_gold', label: 'Forms - Sell Gold Page' },
  { key: 'forms_release_pledged_gold', label: 'Forms - Release Pledged Gold Page' },
  { key: 'forms_about', label: 'Forms - About Us' },
] as const

export type AdminPermission = (typeof adminPermissionItems)[number]['key']

export const allAdminPermissions = adminPermissionItems.map((item) => item.key)

const adminPermissionSet = new Set<string>(allAdminPermissions)

export function normalizeAdminRole(value: unknown): AdminRole {
  return value === 'super_admin' ? 'super_admin' : 'custom'
}

export function normalizeAdminPermissions(value: unknown): AdminPermission[] {
  const values = Array.isArray(value) ? value : []
  return values.filter((permission): permission is AdminPermission =>
    adminPermissionSet.has(String(permission)),
  )
}

export function hasAdminPermission({
  permission,
  permissions,
  role,
}: {
  permission: AdminPermission
  permissions?: readonly string[] | null
  role?: string | null
}) {
  return role === 'super_admin' || Boolean(permissions?.includes(permission))
}

export function routePermissionForPath(pathname: string): AdminPermission | null {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'
  const exactMatches: Record<string, AdminPermission> = {
    '/dashboard/index': 'dashboard',
    '/users/index': 'users',
    '/admins/index': 'admins',
    '/admins/add': 'admins',
    '/orders/pending/index': 'orders_pending',
    '/orders/delivered/index': 'orders_delivered',
    '/orders/rejected/index': 'orders_rejected',
    '/goldcategories/index': 'goldcategories_index',
    '/goldcategories/add': 'goldcategories_add',
    '/product/index': 'product_index',
    '/product/create': 'product_create',
    '/buying/gold/rates': 'rates_buying',
    '/selling/gold/rates': 'rates_selling',
    '/blogs/index': 'blogs',
    '/faqs/index': 'faqs',
    '/seo/index': 'seo',
    '/blog-migration': 'blog_migration',
    '/branches/index': 'branches_index',
    '/branches/add': 'branches_add',
    '/enquiry/index': 'forms_filter',
    '/branch/contact/index': 'forms_branch',
    '/contact/index': 'forms_contact',
    '/home/contact/index': 'forms_home',
    '/landing/contact/index': 'forms_landing',
    '/ads/contact/index': 'forms_ads',
    '/blog/contact/index': 'forms_blog',
    '/service/contact/index': 'forms_service',
    '/sell-gold/contact/index': 'forms_sell_gold',
    '/release-pledged-gold/contact/index': 'forms_release_pledged_gold',
    '/about/contact/index': 'forms_about',
  }

  return exactMatches[normalizedPath] || apiPermissionForPath(normalizedPath)
}

export function apiPermissionForPath(pathname: string): AdminPermission | null {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/'

  if (isPathOrChild(normalizedPath, '/api/admins')) return 'admins'
  if (isPathOrChild(normalizedPath, '/api/enquiry')) return 'forms_filter'
  if (isPathOrChild(normalizedPath, '/api/orders')) return 'orders_pending'
  if (isPathOrChild(normalizedPath, '/api/goldcategories')) return 'goldcategories_index'
  if (isPathOrChild(normalizedPath, '/api/product')) return 'product_index'
  if (isPathOrChild(normalizedPath, '/api/rates')) return 'rates_buying'
  if (isPathOrChild(normalizedPath, '/api/buying/gold/rates')) return 'rates_buying'
  if (isPathOrChild(normalizedPath, '/api/blog-posts')) return 'blogs'
  if (isPathOrChild(normalizedPath, '/api/faqs')) return 'faqs'
  if (isPathOrChild(normalizedPath, '/api/seo')) return 'seo'
  if (isPathOrChild(normalizedPath, '/api/blog-migration')) return 'blog_migration'
  if (isPathOrChild(normalizedPath, '/api/branches')) return 'branches_index'

  return null
}

export function isPathOrChild(pathname: string, basePath: string) {
  return pathname === basePath || pathname.startsWith(`${basePath}/`)
}
