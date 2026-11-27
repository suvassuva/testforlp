'use client'

import {
  BadgeIndianRupee,
  Boxes,
  ChevronDown,
  Database,
  FileText,
  CircleHelp,
  Home,
  ListOrdered,
  PackagePlus,
  SearchCheck,
  ShieldCheck,
  Table2,
  Users,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { hasAdminPermission, type AdminPermission, type AdminRole } from '@/lib/adminPermissions'
import { getShowCatPreference, onShowCatPreferenceChange } from '@/lib/sidebarCatPreference'
import { SidebarCat } from './SidebarCat'

type MenuItem = {
  children?: MenuItem[]
  href?: string
  icon?: LucideIcon
  label: string
  permission?: AdminPermission
}

const menuGroups: { items: MenuItem[]; title: string }[] = [
  {
    title: 'MENU',
    items: [
      { href: '/dashboard/index', icon: Home, label: 'Dashboard', permission: 'dashboard' },
      { href: '/users/index', icon: Users, label: 'Users', permission: 'users' },
      {
        children: [
          { href: '/admins/index', label: 'All Admins', permission: 'admins' },
          { href: '/admins/add', label: 'Add Admin', permission: 'admins' },
        ],
        icon: ShieldCheck,
        label: 'Admins',
        permission: 'admins',
      },
      {
        children: [
          { href: '/orders/pending/index', label: 'Pending', permission: 'orders_pending' },
          { href: '/orders/delivered/index', label: 'Delivered', permission: 'orders_delivered' },
          { href: '/orders/rejected/index', label: 'Rejected', permission: 'orders_rejected' },
        ],
        icon: ListOrdered,
        label: 'Orders',
      },
      {
        children: [
          {
            href: '/goldcategories/index',
            label: 'All Gold Categories',
            permission: 'goldcategories_index',
          },
          {
            href: '/goldcategories/add',
            label: 'Add Gold Category',
            permission: 'goldcategories_add',
          },
        ],
        icon: Boxes,
        label: 'Gold Categories',
      },
      {
        children: [
          { href: '/product/index', label: 'Product List', permission: 'product_index' },
          { href: '/product/create', label: 'Store Product', permission: 'product_create' },
        ],
        icon: PackagePlus,
        label: 'Product',
      },
      {
        children: [
          { href: '/buying/gold/rates', label: 'Buying Gold Rate', permission: 'rates_buying' },
          { href: '/selling/gold/rates', label: 'Selling Gold Rate', permission: 'rates_selling' },
        ],
        icon: BadgeIndianRupee,
        label: 'Rates',
      },
      { href: '/blogs/index', icon: FileText, label: 'Blog Posts', permission: 'blogs' },
      { href: '/faqs/index', icon: CircleHelp, label: 'FAQ Library', permission: 'faqs' },
      { href: '/seo/index', icon: SearchCheck, label: 'SEO', permission: 'seo' },
      {
        href: '/blog-migration',
        icon: Database,
        label: 'Blog Migration',
        permission: 'blog_migration',
      },
      {
        children: [
          { href: '/branches/index', label: 'All Branches', permission: 'branches_index' },
          { href: '/branches/add', label: 'Add Branch', permission: 'branches_add' },
        ],
        icon: Table2,
        label: 'Branches',
      },
      {
        children: [
          { href: '/enquiry/index', label: 'Enquiry Filter', permission: 'forms_filter' },
          { href: '/branch/contact/index', label: 'Branch', permission: 'forms_branch' },
          { href: '/contact/index', label: 'Contacts', permission: 'forms_contact' },
          { href: '/home/contact/index', label: 'Home Page', permission: 'forms_home' },
          { href: '/landing/contact/index', label: 'Landing Page', permission: 'forms_landing' },
          { href: '/ads/contact/index', label: 'Ads Page', permission: 'forms_ads' },
          { href: '/blog/contact/index', label: 'Blog Page', permission: 'forms_blog' },
          { href: '/service/contact/index', label: 'Service Page', permission: 'forms_service' },
          {
            href: '/sell-gold/contact/index',
            label: 'Sell Gold Page',
            permission: 'forms_sell_gold',
          },
          {
            href: '/release-pledged-gold/contact/index',
            label: 'Release Pledged Gold Page',
            permission: 'forms_release_pledged_gold',
          },
          { href: '/about/contact/index', label: 'About Us', permission: 'forms_about' },
        ],
        icon: Table2,
        label: 'Forms',
      },
    ],
  },
]

const collapsibleMenuLabels = menuGroups.flatMap((group) =>
  group.items.filter((item) => item.children).map((item) => item.label),
)

function filterVisibleMenuItem(
  item: MenuItem,
  role?: AdminRole | null,
  permissions?: readonly string[] | null,
): MenuItem | null {
  if (item.permission && !hasAdminPermission({ permission: item.permission, permissions, role })) {
    return null
  }

  if (!item.children) return item

  const children = item.children
    .map((child) => filterVisibleMenuItem(child, role, permissions))
    .filter((child): child is MenuItem => Boolean(child))

  if (!children.length) return null

  return { ...item, children }
}

export function AdminSidebar({
  permissions,
  role,
}: {
  permissions?: readonly string[] | null
  role?: AdminRole | null
}) {
  const pathname = usePathname()
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({})
  const [showCat, setShowCat] = useState(true)

  useEffect(() => {
    setShowCat(getShowCatPreference())
    return onShowCatPreferenceChange(setShowCat)
  }, [])
  const visibleMenuGroups = menuGroups
    .map((group) => ({
      ...group,
      items: group.items
        .map((item) => filterVisibleMenuItem(item, role, permissions))
        .filter((item): item is MenuItem => Boolean(item)),
    }))
    .filter((group) => group.items.length > 0)

  function toggleMenu(label: string) {
    setOpenMenus((currentMenus) => {
      const isOpening = !currentMenus[label]
      const closedMenus = Object.fromEntries(
        collapsibleMenuLabels.map((menuLabel) => [menuLabel, false]),
      )

      if (!isOpening) {
        return { ...closedMenus, [label]: false }
      }

      return { ...closedMenus, [label]: true }
    })
  }

  return (
    <nav className="space-y-7 px-9 py-3">
      {visibleMenuGroups.map((group, groupIndex) => (
        <div key={`${group.title}-${groupIndex}`}>
          <p className="mb-4 text-xs font-bold tracking-[0.06em] text-[#667085]">{group.title}</p>
          <div className="space-y-1">
            {group.items.map(({ children, href, icon: Icon, label }) => {
              const isActive = isMenuItemActive(pathname, { children, href, label })
              const isOpen = openMenus[label] ?? isActive
              const className = `flex h-[37px] w-full items-center rounded-md px-3 text-left text-sm transition-colors ${
                isActive
                  ? 'bg-[#e6f1ef] font-semibold text-[#287f71]'
                  : 'text-[#29364d] hover:bg-[#f2f8f6]'
              }`
              const content = (
                <>
                  {Icon ? (
                    <Icon className="mr-2 h-4 w-4" strokeWidth={1.8} />
                  ) : (
                    <span className="mr-7" />
                  )}
                  <span className={isActive ? 'font-semibold' : undefined}>{label}</span>
                  {children ? (
                    <ChevronDown
                      className={`ml-auto h-4 w-4 transition ${isOpen ? 'rotate-0' : '-rotate-90'}`}
                      strokeWidth={1.8}
                    />
                  ) : null}
                </>
              )

              return (
                <div key={label}>
                  {children ? (
                    <button
                      className={`${className} cursor-pointer`}
                      onClick={() => toggleMenu(label)}
                      type="button"
                    >
                      {content}
                    </button>
                  ) : href ? (
                    <Link className={className} href={href}>
                      {content}
                    </Link>
                  ) : (
                    <div className={className}>{content}</div>
                  )}

                  {children && isOpen ? (
                    <div className="ml-6 mt-1 space-y-1 border-l border-[#e6eaef] pl-3">
                      {children.map((child) =>
                        child.href ? (
                          <Link
                            className={`flex h-8 items-center rounded-md px-3 text-sm transition-colors ${
                              isSamePath(pathname, child.href)
                                ? 'bg-[#e6f1ef] font-semibold text-[#287f71]'
                                : 'text-[#536173] hover:bg-[#f2f8f6]'
                            }`}
                            href={child.href}
                            key={child.label}
                          >
                            {child.label}
                          </Link>
                        ) : (
                          <div
                            className="flex h-8 items-center rounded-md px-3 text-sm text-[#536173]"
                            key={child.label}
                          >
                            {child.label}
                          </div>
                        ),
                      )}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      ))}
      {showCat ? <SidebarCat /> : null}
    </nav>
  )
}

function isSamePath(pathname: string, href: string) {
  return pathname === href || pathname === `${href}/`
}

function isMenuItemActive(pathname: string, item: MenuItem) {
  if (item.href && isSamePath(pathname, item.href)) {
    return true
  }

  return item.children?.some((child) => child.href && isSamePath(pathname, child.href)) ?? false
}
