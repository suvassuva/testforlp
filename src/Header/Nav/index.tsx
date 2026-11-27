'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'

import type { Header as HeaderType } from '@/payload-types'
import type { AdminSession } from '@/lib/adminAuth'

import { CMSLink } from '@/components/Link'
import { CART_UPDATED_EVENT, getCartCount } from '@/lib/cart'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ArrowRight,
  BadgeIndianRupee,
  Boxes,
  Calculator,
  ChevronDown,
  Coins,
  Gem,
  Globe2,
  KeyRound,
  Landmark,
  LocateFixed,
  LogOut,
  MapPin,
  Menu,
  Phone,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  ShoppingCart,
  UserCircle,
  X,
} from 'lucide-react'

const branchLinks = [
  {
    description: 'Bengaluru, Mysuru, Mangaluru and more.',
    href: '/branches/karnataka',
    image: '/bangalore.png',
    label: 'Karnataka',
  },
  {
    description: 'Chennai, Coimbatore, Madurai and more.',
    href: '/branches/tamilnadu',
    image: '/chennai.png',
    label: 'Tamil Nadu',
  },
  {
    description: 'Vijayawada, Visakhapatnam, Guntur and more.',
    href: '/branches/andhra-pradesh',
    image: '/amaravathi.png',
    label: 'Andhra Pradesh',
  },
  {
    description: 'Hyderabad, Secunderabad and nearby areas.',
    href: '/branches/telangana',
    image: '/hyderabad.png',
    label: 'Telangana',
  },
  {
    description: 'Trusted gold buying services across Pondicherry.',
    href: '/branches/pondicherry',
    image: '/pondicherry.png',
    label: 'Pondicherry',
  },
] as const

const serviceLinks = [
  {
    description: 'Transparent testing and the best value for your gold.',
    href: '/services/sell-gold',
    icon: Scale,
    label: 'Sell Gold',
  },
  {
    description: 'Old and unused gold, valued with complete clarity.',
    href: '/services/sell-old-gold',
    icon: Sparkles,
    label: 'Sell Old Gold',
  },
  {
    description: 'Turn your gold into instant funds through a simple process.',
    href: '/services/sell-gold-for-cash',
    icon: BadgeIndianRupee,
    label: 'Sell Gold for Cash',
  },
  {
    description: 'Get a fair value for chains, rings and ornaments.',
    href: '/services/sell-gold-jewellery',
    icon: Gem,
    label: 'Sell Gold Jewellery',
  },
  {
    description: 'Redeem pledged gold with secure, guided assistance.',
    href: '/services/release-pledged-gold',
    icon: Landmark,
    label: 'Release Pledged Gold',
  },
  {
    description: 'Sell gold coins at a transparent live-market rate.',
    href: '/services/sell-gold-coins',
    icon: Coins,
    label: 'Sell Gold Coins',
  },
  {
    description: 'Professional buying for jewellery, coins and bars.',
    href: '/services/gold-buying',
    icon: ShieldCheck,
    label: 'Gold Buying',
  },
  {
    description: 'Convert gold bars and biscuits securely and quickly.',
    href: '/services/sell-gold-bars',
    icon: Boxes,
    label: 'Sell Gold Bars',
  },
  {
    description: 'Exchange old gold and walk away with instant cash.',
    href: '/services/exchange-gold-for-cash',
    icon: RefreshCw,
    label: 'Exchange Gold for Cash',
  },
  {
    description: 'Start online, then complete a safe branch valuation.',
    href: '/services/sell-gold-online',
    icon: Globe2,
    label: 'Sell Gold Online',
  },
] as const

const purityService = {
  description: 'Understand how 18K, 22K and 24K purity affects your payout.',
  href: '/services/sell-gold-by-purity',
  icon: Gem,
  label: 'Sell Gold by Purity',
} as const

function isNavItemActive(pathname: string, label: string, href?: string | null) {
  const normalizedLabel = label.toLowerCase()

  if (normalizedLabel === 'home') return pathname === '/'
  if (normalizedLabel === 'about')
    return pathname === '/about-us' || pathname.startsWith('/about-us/')
  if (normalizedLabel.includes('services'))
    return pathname === '/services' || pathname.startsWith('/services/')
  if (normalizedLabel === 'branches') {
    return pathname === '/branches' || pathname.startsWith('/branches/') || pathname === '/nearby'
  }
  if (normalizedLabel === 'blog') {
    return (
      pathname === '/blogs' ||
      pathname.startsWith('/blogs/') ||
      pathname.startsWith('/posts/') ||
      pathname.startsWith('/category/')
    )
  }
  if (normalizedLabel === 'contact') return pathname === '/contact-us'
  if (normalizedLabel === 'login' || normalizedLabel === 'account') {
    return ['/login', '/register', '/profile', '/change-password', '/my/orders'].some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  }
  if (!href || href === '/') return false
  return pathname === href || pathname.startsWith(`${href.replace(/\/$/, '')}/`)
}

function scrollToOurServices() {
  const target = document.getElementById('our-services')
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth' })
  window.history.replaceState(null, '', '/#our-services')
}

function useSellGoldClick() {
  const router = useRouter()

  return useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault()
      if (window.location.pathname === '/') {
        scrollToOurServices()
        return
      }
      router.push('/#our-services')
    },
    [router],
  )
}

function navHighlightClass(isActive: boolean, useParentGroup = false) {
  const interactionClass = useParentGroup
    ? 'group-hover:!text-[#f0bd45] group-focus-within:!text-[#f0bd45]'
    : 'hover:!text-[#f0bd45] focus-visible:!text-[#f0bd45]'

  return `py-2 transition-colors duration-200 ${interactionClass} ${isActive ? '!text-[#f0bd45]' : ''}`
}

type MegaMenuName = 'branches' | 'services'

type MegaMenuControl = {
  closeMenu: () => void
  isOpen: boolean
  openMenu: (immediate?: boolean) => void
}

export const HeaderNav: React.FC<{
  data: HeaderType
  inverse?: boolean
  user: AdminSession | null
}> = ({ data, inverse, user }) => {
  const navItems = data?.navItems || []
  const pathname = usePathname()
  const handleSellGoldClick = useSellGoldClick()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openMegaMenu, setOpenMegaMenu] = useState<MegaMenuName | null>(null)
  const navRef = useRef<HTMLElement>(null)
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const linkClass = inverse ? 'text-white/90 hover:text-white' : 'hover:text-[#b71920]'

  const clearMegaMenuTimers = useCallback(() => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    openTimerRef.current = null
    closeTimerRef.current = null
  }, [])

  const showMegaMenu = useCallback(
    (menu: MegaMenuName, immediate = false) => {
      clearMegaMenuTimers()
      if (immediate) {
        setOpenMegaMenu(menu)
        return
      }
      openTimerRef.current = setTimeout(() => setOpenMegaMenu(menu), 60)
    },
    [clearMegaMenuTimers],
  )

  const scheduleMegaMenuClose = useCallback(() => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => setOpenMegaMenu(null), 200)
  }, [])

  const closeMegaMenuImmediately = useCallback(() => {
    clearMegaMenuTimers()
    setOpenMegaMenu(null)
  }, [clearMegaMenuTimers])

  const getMegaMenuControl = (menu: MegaMenuName): MegaMenuControl => ({
    closeMenu: scheduleMegaMenuClose,
    isOpen: openMegaMenu === menu,
    openMenu: (immediate = false) => showMegaMenu(menu, immediate),
  })

  useEffect(() => clearMegaMenuTimers, [clearMegaMenuTimers])

  useEffect(() => {
    if (!openMegaMenu) return

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMegaMenuImmediately()
    }
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        closeMegaMenuImmediately()
      }
    }

    window.addEventListener('scroll', closeMegaMenuImmediately, true)
    window.addEventListener('wheel', closeMegaMenuImmediately, { passive: true })
    window.addEventListener('touchmove', closeMegaMenuImmediately, { passive: true })
    window.addEventListener('resize', closeMegaMenuImmediately)
    window.addEventListener('keydown', closeOnEscape)
    window.addEventListener('pointerdown', closeOnOutsidePointer)
    return () => {
      window.removeEventListener('scroll', closeMegaMenuImmediately, true)
      window.removeEventListener('wheel', closeMegaMenuImmediately)
      window.removeEventListener('touchmove', closeMegaMenuImmediately)
      window.removeEventListener('resize', closeMegaMenuImmediately)
      window.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('pointerdown', closeOnOutsidePointer)
    }
  }, [closeMegaMenuImmediately, openMegaMenu])

  useEffect(() => {
    closeMegaMenuImmediately()
  }, [closeMegaMenuImmediately, pathname])

  useEffect(() => {
    if (!mobileOpen) return

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setMobileOpen(false)
      }
    }

    window.addEventListener('keydown', closeOnEscape)
    window.addEventListener('pointerdown', closeOnOutsideClick)
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      window.removeEventListener('pointerdown', closeOnOutsideClick)
    }
  }, [mobileOpen])

  return (
    <nav
      className={`relative flex items-center text-[15px] font-medium ${inverse ? 'text-white' : 'text-neutral-700'}`}
      ref={navRef}
    >
      <div className="hidden items-center gap-6 lg:flex">
        {navItems.length > 0 ? (
          <>
            {navItems.map(({ link }, i) =>
              link.label?.toLowerCase() === 'branches' ? (
                <BranchesDropdown
                  control={getMegaMenuControl('branches')}
                  key={i}
                  linkClass={linkClass}
                />
              ) : link.label?.toLowerCase().includes('services') ? (
                <ServicesDropdown
                  control={getMegaMenuControl('services')}
                  key={i}
                  linkClass={linkClass}
                />
              ) : (
                <CMSLink
                  className={`${linkClass} ${navHighlightClass(isNavItemActive(pathname, link.label || '', link.url))}`}
                  key={i}
                  {...link}
                  appearance="link"
                  prefetch={false}
                />
              ),
            )}
            <Link
              prefetch={false}
              className={linkClass}
              href="/#our-services"
              onClick={handleSellGoldClick}
            >
              <SellGoldLabel />
            </Link>
            <Link
              prefetch={false}
              className={`${linkClass} ${navHighlightClass(isNavItemActive(pathname, 'Blog', '/blogs'))}`}
              href="/blogs"
            >
              Blog
            </Link>
            <AuthLinks inverse={inverse} linkClass={linkClass} user={user} />
            <CartLink inverse={inverse} isLoggedIn={Boolean(user)} />
          </>
        ) : (
          <DefaultNavLinks
            branchesControl={getMegaMenuControl('branches')}
            inverse={inverse}
            linkClass={linkClass}
            servicesControl={getMegaMenuControl('services')}
            user={user}
          />
        )}
      </div>

      <a
        aria-label="Call 8880 300 300"
        className="mr-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#8f0d13] px-3 text-xs font-bold text-white transition-colors hover:bg-[#760a0f] lg:hidden"
        href="tel:+918880300300"
      >
        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
        8880 300 300
      </a>
      <CartLink className="mr-3 lg:hidden" inverse={inverse} isLoggedIn={Boolean(user)} />

      <button
        aria-controls="mobile-navigation"
        aria-expanded={mobileOpen}
        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        className={`flex h-11 w-8 items-center justify-center transition duration-200 active:scale-95 lg:hidden ${
          inverse ? 'text-white/90 hover:text-white' : 'text-[#41515d] hover:text-[#b71920]'
        }`}
        onClick={() => setMobileOpen((open) => !open)}
        type="button"
      >
        {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      <div
        aria-hidden={!mobileOpen}
        className={`absolute right-0 top-[calc(100%+18px)] z-50 max-h-[calc(100vh-7rem)] w-[min(82vw,310px)] origin-top-right overflow-y-auto overscroll-contain bg-white py-3 text-neutral-900 transition-[opacity,transform,visibility] duration-200 ease-out lg:hidden ${
          mobileOpen
            ? 'visible translate-y-0 scale-100 opacity-100'
            : 'invisible -translate-y-2 scale-[0.98] opacity-0'
        }`}
        id="mobile-navigation"
        inert={!mobileOpen}
        onClick={() => setMobileOpen(false)}
      >
        {navItems.length > 0 ? (
          <>
            {navItems.map(({ link }, i) =>
              link.label?.toLowerCase() === 'branches' ? (
                <MobileBranchesDropdown key={i} />
              ) : link.label?.toLowerCase().includes('services') ? (
                <MobileServicesDropdown key={i} />
              ) : (
                <CMSLink
                  className="block px-6 py-3 font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
                  key={i}
                  {...link}
                  appearance="link"
                  prefetch={false}
                />
              ),
            )}
            <Link
              prefetch={false}
              className="block px-6 py-3 font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
              href="/#our-services"
              onClick={handleSellGoldClick}
            >
              <SellGoldLabel />
            </Link>
            <Link
              prefetch={false}
              className="block px-6 py-3 font-semibold hover:bg-[#fff5e6]"
              href="/blogs"
            >
              Blog
            </Link>
            <MobileAuthLinks user={user} />
          </>
        ) : (
          <DefaultMobileNavLinks user={user} />
        )}
        <a
          className="mt-2 flex items-center gap-2 bg-[#9f0d14] px-6 py-4 font-bold text-white"
          href="tel:+918880300300"
        >
          <Phone className="h-4 w-4" /> 8880 300 300
        </a>
      </div>
    </nav>
  )
}

function DefaultNavLinks({
  branchesControl,
  inverse,
  linkClass,
  servicesControl,
  user,
}: {
  branchesControl: MegaMenuControl
  inverse?: boolean
  linkClass: string
  servicesControl: MegaMenuControl
  user: AdminSession | null
}) {
  const pathname = usePathname()
  const handleSellGoldClick = useSellGoldClick()

  return (
    <>
      <Link
        prefetch={false}
        className={`${linkClass} ${navHighlightClass(isNavItemActive(pathname, 'Home', '/'))}`}
        href="/"
      >
        Home
      </Link>
      <Link
        prefetch={false}
        className={`${linkClass} ${navHighlightClass(isNavItemActive(pathname, 'About', '/about-us'))}`}
        href="/about-us"
      >
        About
      </Link>
      <ServicesDropdown control={servicesControl} linkClass={linkClass} />
      <Link
        prefetch={false}
        className={linkClass}
        href="/#our-services"
        onClick={handleSellGoldClick}
      >
        <SellGoldLabel />
      </Link>
      <BranchesDropdown control={branchesControl} linkClass={linkClass} />
      <Link
        prefetch={false}
        className={`${linkClass} ${navHighlightClass(isNavItemActive(pathname, 'Blog', '/blogs'))}`}
        href="/blogs"
      >
        Blog
      </Link>
      <Link
        prefetch={false}
        className={`hidden xl:inline ${linkClass} ${navHighlightClass(isNavItemActive(pathname, 'Contact', '/contact-us'))}`}
        href="/contact-us"
      >
        Contact
      </Link>
      <AuthLinks inverse={inverse} linkClass={linkClass} user={user} />
      <CartLink inverse={inverse} isLoggedIn={Boolean(user)} />
      <a
        className={`flex items-center gap-2 font-bold ${inverse ? 'text-white' : 'text-[#b71920]'}`}
        href="tel:+918880300300"
      >
        <Phone className="h-4 w-4" /> 8880 300 300
      </a>
    </>
  )
}

function DefaultMobileNavLinks({ user }: { user: AdminSession | null }) {
  const handleSellGoldClick = useSellGoldClick()
  const links = [
    ['Home', '/'],
    ['About', '/about-us'],
    ['Sell Gold', '/#our-services'],
    ['Blog', '/blogs'],
    ['Contact', '/contact-us'],
  ]

  return (
    <>
      {links.slice(0, 2).map(([label, href]) => (
        <Link
          prefetch={false}
          className="block px-6 py-3 font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
          href={href}
          key={href}
        >
          {label}
        </Link>
      ))}
      <MobileServicesDropdown />
      <MobileBranchesDropdown />
      {links.slice(2).map(([label, href]) => (
        <Link
          prefetch={false}
          className="block px-6 py-3 font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
          href={href}
          key={href}
          onClick={href === '/#our-services' ? handleSellGoldClick : undefined}
        >
          {href === '/#our-services' ? <SellGoldLabel /> : label}
        </Link>
      ))}
      <MobileAuthLinks user={user} />
    </>
  )
}

function SellGoldLabel() {
  return (
    <span className="buy-gold-border-shine">
      <span aria-hidden="true" className="buy-gold-border-shine-spin" />
      Sell Gold
    </span>
  )
}

function CartLink({
  className = '',
  inverse,
  isLoggedIn,
}: {
  className?: string
  inverse?: boolean
  isLoggedIn: boolean
}) {
  const [cartCount, setCartCount] = useState(0)

  useEffect(() => {
    const syncCartCount = () => setCartCount(getCartCount())

    syncCartCount()
    window.addEventListener(CART_UPDATED_EVENT, syncCartCount)
    window.addEventListener('storage', syncCartCount)
    return () => {
      window.removeEventListener(CART_UPDATED_EVENT, syncCartCount)
      window.removeEventListener('storage', syncCartCount)
    }
  }, [])

  return (
    <Link
      prefetch={false}
      aria-label="View cart"
      className={`relative inline-flex h-11 w-8 shrink-0 items-center justify-center transition-colors ${
        inverse ? 'text-white/90 hover:text-white' : 'text-[#41515d] hover:text-[#b71920]'
      } ${className}`}
      href={isLoggedIn ? '/checkout' : '/login?redirect=/checkout'}
    >
      <ShoppingCart className="h-5 w-5" aria-hidden="true" />
      {cartCount > 0 ? (
        <span className="absolute -right-1 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border border-[#e5bd68] bg-[#fff1c7] px-1 text-[11px] font-bold leading-none text-[#8f0d13]">
          {cartCount}
        </span>
      ) : null}
    </Link>
  )
}

function AuthLinks({
  inverse,
  linkClass,
  user,
}: {
  inverse?: boolean
  linkClass: string
  user: AdminSession | null
}) {
  const pathname = usePathname()
  const accountActive = isNavItemActive(pathname, user ? 'Account' : 'Login')

  if (user) {
    const displayName = user.name || user.email

    return (
      <div className="group relative">
        <button
          className={`inline-flex h-9 max-w-44 items-center gap-2 rounded-md px-3 text-sm font-bold transition ${navHighlightClass(accountActive, true)} ${
            inverse
              ? 'bg-white text-[#9f0d14] hover:bg-[#fff3e6]'
              : 'bg-[#9f0d14] text-white hover:bg-[#7f0a10]'
          }`}
          type="button"
        >
          <UserCircle className="h-4 w-4 shrink-0" />
          <span className="truncate">{displayName}</span>
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
        </button>
        <div className="invisible absolute right-0 top-full z-50 w-56 pt-3 opacity-0 transition-[opacity,visibility,transform] duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
          <div className="overflow-hidden rounded-md border border-[#f0d7b8] bg-white py-2 text-neutral-900 shadow-xl">
            <Link
              prefetch={false}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
              href="/profile"
            >
              <UserCircle className="h-4 w-4" /> Profile
            </Link>
            <Link
              prefetch={false}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
              href="/my/orders"
            >
              <ShoppingCart className="h-4 w-4" /> My Orders
            </Link>
            <Link
              prefetch={false}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
              href="/change-password"
            >
              <KeyRound className="h-4 w-4" /> Change Password
            </Link>
            <form action="/api/user-logout" method="post">
              <button
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-[#9f0d14] hover:bg-[#fff5e6]"
                type="submit"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="group relative">
      <Link
        prefetch={false}
        className={`flex items-center gap-1.5 ${linkClass} ${navHighlightClass(accountActive, true)}`}
        href="/login"
      >
        Login
        <ChevronDown className="h-4 w-4 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
      </Link>
      <div className="invisible absolute left-1/2 top-full z-50 w-32 -translate-x-1/2 pt-3 opacity-0 transition-[opacity,visibility,transform] duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
        <div className="border border-[#f0d7b8] bg-white py-1 text-neutral-900 shadow-lg">
          <Link
            prefetch={false}
            className="block px-4 py-2 text-sm font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
            href="/register"
          >
            Register
          </Link>
        </div>
      </div>
    </div>
  )
}

function MobileAuthLinks({ user }: { user: AdminSession | null }) {
  if (user) {
    const displayName = user.name || user.email

    return (
      <div className="mt-2 border-t border-[#f4e6d9] pt-2">
        <div className="px-6 py-2 text-sm font-bold text-[#9f0d14]">{displayName}</div>
        <Link
          prefetch={false}
          className="flex items-center gap-2 px-6 py-3 font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
          href="/profile"
        >
          <UserCircle className="h-4 w-4" /> Profile
        </Link>
        <Link
          prefetch={false}
          className="flex items-center gap-2 px-6 py-3 font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
          href="/my/orders"
        >
          <ShoppingCart className="h-4 w-4" /> My Orders
        </Link>
        <Link
          prefetch={false}
          className="flex items-center gap-2 px-6 py-3 font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
          href="/change-password"
        >
          <KeyRound className="h-4 w-4" /> Change Password
        </Link>
        <form action="/api/user-logout" method="post">
          <button
            className="flex w-full items-center gap-2 px-6 py-3 text-left font-semibold text-[#9f0d14] hover:bg-[#fff5e6]"
            type="submit"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </form>
      </div>
    )
  }

  return <MobileGuestAuthLinks />
}

function MobileGuestAuthLinks() {
  const [open, setOpen] = useState(false)

  return (
    <div>
      <div className="flex items-center hover:bg-[#fff5e6] hover:text-[#9f0d14]">
        <Link prefetch={false} className="flex-1 px-6 py-3 font-semibold" href="/login">
          Login
        </Link>
        <button
          aria-expanded={open}
          aria-label={open ? 'Hide registration link' : 'Show registration link'}
          className="flex h-12 w-14 items-center justify-center"
          onClick={(event) => {
            event.stopPropagation()
            setOpen((current) => !current)
          }}
          type="button"
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          />
        </button>
      </div>
      <div
        className={`grid overflow-hidden bg-[#fff8ef] transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="min-h-0">
          <Link
            prefetch={false}
            className="block px-7 py-2 text-sm font-semibold text-[#9f0d14]"
            href="/register"
          >
            Register
          </Link>
        </div>
      </div>
    </div>
  )
}

function ServicesDropdown({ control, linkClass }: { control: MegaMenuControl; linkClass: string }) {
  const PurityIcon = purityService.icon
  const pathname = usePathname()
  const isActive = pathname === '/services' || pathname.startsWith('/services/')

  return (
    <div
      className="group relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) control.closeMenu()
      }}
      onFocusCapture={() => control.openMenu(true)}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') control.openMenu()
      }}
      onPointerLeave={control.closeMenu}
    >
      <Link
        prefetch={false}
        aria-controls="services-mega-menu"
        aria-expanded={control.isOpen}
        aria-haspopup="true"
        className={`flex items-center gap-1.5 ${navHighlightClass(isActive, true)} ${linkClass}`}
        href="/services"
      >
        Services
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${control.isOpen ? 'rotate-180' : ''}`}
        />
      </Link>
      <span aria-hidden="true" className="absolute -inset-x-4 top-full h-8" />
      <div
        aria-hidden={!control.isOpen}
        className={`fixed left-1/2 top-24 z-50 w-[min(980px,calc(100vw-32px))] -translate-x-1/2 transition-[opacity,visibility,transform] duration-200 ease-out ${
          control.isOpen
            ? 'visible translate-y-0 opacity-100'
            : 'pointer-events-none invisible -translate-y-2 opacity-0'
        }`}
        id="services-mega-menu"
        inert={!control.isOpen}
      >
        <div className="overflow-hidden rounded-[8px] border border-[#ecd9c3] bg-[#fffaf5] p-4 text-neutral-900 shadow-[0_24px_70px_rgba(74,25,13,0.22)] xl:p-5">
          <div className="grid gap-4 lg:grid-cols-[238px_1fr] xl:grid-cols-[258px_1fr]">
            <Link
              prefetch={false}
              className="group/feature relative min-h-[430px] overflow-hidden rounded-[6px] bg-[linear-gradient(145deg,#65070d_0%,#980d15_58%,#b81820_100%)] p-7 text-white"
              href="/services"
            >
              <div className="relative z-10">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#e6b94f]">
                  Our services
                </p>
                <p className="mt-4 font-serif text-[27px] font-bold leading-[1.25] text-white">
                  Trusted gold solutions, undeniable value.
                </p>
                <span className="mt-6 block h-1 w-9 rounded-full bg-[#e6b94f]" />
                <p className="mt-6 text-sm leading-6 text-white/80">
                  From selling to pledging, get transparent and secure service tailored for you.
                </p>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-[34%]">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#77080d]/10 to-[#5a0509]/35" />
                <Image
                  alt="Gold rings on red fabric"
                  className="object-cover object-center transition duration-500 group-hover/feature:scale-105"
                  fill
                  sizes="258px"
                  src="/jewellary/jewellry_ring.jpg"
                />
              </div>
              <span className="absolute bottom-5 right-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#e6b94f] text-[#6d080d] transition-transform group-hover/feature:translate-x-1">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>

            <div className="flex min-w-0 flex-col">
              <div className="relative grid flex-1 grid-cols-2 before:absolute before:inset-y-3 before:left-1/2 before:w-px before:bg-[#eadfd2]">
                {serviceLinks.map(({ description, href, icon: Icon, label }, index) => (
                  <Link
                    prefetch={false}
                    className={`group/item flex min-h-[82px] items-center gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-white ${index % 2 === 1 ? 'ml-3' : 'mr-3'}`}
                    href={href}
                    key={label}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#fff2e8] text-[#b71920] transition-colors group-hover/item:bg-[#b71920] group-hover/item:text-white">
                      <Icon className="h-[22px] w-[22px]" strokeWidth={1.7} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[14px] font-bold leading-5 text-neutral-950 transition-colors group-hover/item:text-[#a80e15]">
                        {label}
                      </strong>
                      <span className="mt-1 block text-[11px] leading-[1.45] text-neutral-500">
                        {description}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover/item:translate-x-1 group-hover/item:text-[#a80e15]" />
                  </Link>
                ))}
              </div>

              <div className="mt-3 grid items-center gap-3 rounded-md border border-[#e4bd80] bg-white/70 px-5 py-3 sm:grid-cols-[1fr_auto]">
                <Link
                  prefetch={false}
                  className="group/purity flex items-center gap-3"
                  href={purityService.href}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fff2e8] text-[#b71920]">
                    <PurityIcon className="h-5 w-5" strokeWidth={1.7} />
                  </span>
                  <span>
                    <strong className="block text-sm font-bold text-neutral-950 group-hover/purity:text-[#a80e15]">
                      {purityService.label}
                    </strong>
                    <span className="mt-0.5 block text-[11px] text-neutral-500">
                      {purityService.description}
                    </span>
                  </span>
                </Link>
                <Link
                  prefetch={false}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#a80e15] px-5 text-sm font-bold text-white transition-colors hover:bg-[#800a10]"
                  href="/services/sell-gold-calculator"
                >
                  <Calculator className="h-4 w-4" /> Calculate Gold Value
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MobileServicesDropdown() {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  return (
    <div>
      <button
        aria-expanded={open}
        className="flex w-full items-center justify-between px-6 py-3 text-left font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
        onClick={(event) => {
          event.stopPropagation()
          setOpen((current) => {
            const next = !current
            if (next) setMounted(true)
            return next
          })
        }}
        type="button"
      >
        Services
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        className={`grid overflow-hidden bg-[#fff8ef] transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        onTransitionEnd={(event) => {
          if (event.propertyName === 'grid-template-rows' && !open) setMounted(false)
        }}
      >
        <div className="min-h-0">
          {mounted ? (
            <>
              <Link
                prefetch={false}
                className="flex items-center justify-between bg-[#9f0d14] px-6 py-3 text-sm font-bold text-white"
                href="/services"
              >
                Our Services
                <ArrowRight className="h-4 w-4" />
              </Link>
              {[...serviceLinks, purityService].map(({ href, icon: Icon, label }) => (
                <Link
                  prefetch={false}
                  className="flex items-center gap-3 px-6 py-2.5 text-sm font-medium text-neutral-700 hover:bg-white hover:text-[#9f0d14]"
                  href={href}
                  key={label}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#b71920]">
                    <Icon className="h-4 w-4" strokeWidth={1.7} />
                  </span>
                  <span>{label}</span>
                </Link>
              ))}
              <Link
                prefetch={false}
                className="mx-5 my-3 flex items-center justify-between rounded-lg bg-[#e5ad42] px-4 py-3 text-sm font-bold text-[#5e1115]"
                href="/services/sell-gold-calculator"
              >
                <span className="flex items-center gap-2">
                  <Calculator className="h-4 w-4" /> Gold Calculator
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function BranchesDropdown({ control, linkClass }: { control: MegaMenuControl; linkClass: string }) {
  const pathname = usePathname()
  const isActive =
    pathname === '/branches' || pathname.startsWith('/branches/') || pathname === '/nearby'

  return (
    <div
      className="group relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) control.closeMenu()
      }}
      onFocusCapture={() => control.openMenu(true)}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') control.openMenu()
      }}
      onPointerLeave={control.closeMenu}
    >
      <Link
        prefetch={false}
        aria-controls="branches-mega-menu"
        aria-expanded={control.isOpen}
        aria-haspopup="true"
        className={`flex items-center gap-1.5 ${navHighlightClass(isActive, true)} ${linkClass}`}
        href="/branches"
      >
        Branches
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${control.isOpen ? 'rotate-180' : ''}`}
        />
      </Link>
      <span aria-hidden="true" className="absolute -inset-x-4 top-full h-8" />
      <div
        aria-hidden={!control.isOpen}
        className={`fixed left-1/2 top-24 z-50 w-[min(880px,calc(100vw-32px))] -translate-x-1/2 transition-[opacity,visibility,transform] duration-200 ease-out ${
          control.isOpen
            ? 'visible translate-y-0 opacity-100'
            : 'pointer-events-none invisible -translate-y-2 opacity-0'
        }`}
        id="branches-mega-menu"
        inert={!control.isOpen}
      >
        <div className="overflow-hidden rounded-[8px] border border-[#ecd9c3] bg-[#fffaf5] p-4 text-neutral-900 shadow-[0_24px_70px_rgba(74,25,13,0.22)] xl:p-5">
          <div className="grid gap-4 lg:grid-cols-[238px_1fr] xl:grid-cols-[250px_1fr]">
            <Link
              prefetch={false}
              className="group/branch-feature relative min-h-[390px] overflow-hidden rounded-[6px] bg-[linear-gradient(145deg,#65070d_0%,#980d15_60%,#b81820_100%)] p-7 text-white"
              href="/branches"
            >
              <div className="absolute -bottom-16 -right-20 h-64 w-64 rounded-full border-[28px] border-white/[0.07]" />
              <div className="absolute -bottom-5 -right-9 h-40 w-40 rounded-full border-2 border-[#e5ad42]/25" />
              <div className="relative z-10">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#e6b94f]">
                  Our network
                </p>
                <p className="mt-4 font-serif text-[29px] font-bold leading-[1.2] text-white">
                  Your trusted gold buyer is closer than you think.
                </p>
                <span className="mt-6 block h-1 w-9 rounded-full bg-[#e6b94f]" />
                <p className="mt-6 text-sm leading-6 text-white/80">
                  Visit a secure Attica branch for transparent testing, fair valuation and instant
                  payment.
                </p>
              </div>
              <div className="absolute bottom-7 left-7 right-7 z-10 flex items-center gap-3 rounded-xl bg-white/10 p-4 backdrop-blur-sm">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e5ad42] text-[#69080d]">
                  <MapPin className="h-5 w-5" />
                </span>
                <span>
                  <strong className="block text-xl font-extrabold text-white">200+ branches</strong>
                  <span className="text-[11px] text-white/70">Across South India</span>
                </span>
              </div>
            </Link>

            <div className="flex min-w-0 flex-col">
              <div className="relative grid flex-1 grid-cols-2 before:absolute before:inset-y-3 before:left-1/2 before:w-px before:bg-[#eadfd2]">
                {branchLinks.map(({ description, href, image, label }, index) => (
                  <Link
                    prefetch={false}
                    className={`group/branch flex min-h-[96px] items-center gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-white ${index % 2 === 1 ? 'ml-3' : 'mr-3'} ${index === branchLinks.length - 1 ? 'col-span-2 mr-0 max-w-[calc(50%-12px)]' : ''}`}
                    href={href}
                    key={label}
                  >
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-[#fff2e8]">
                      <Image
                        alt={`${label} branch location`}
                        className="object-cover"
                        fill
                        sizes="56px"
                        src={image}
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[15px] font-bold text-neutral-950 transition-colors group-hover/branch:text-[#a80e15]">
                        {label}
                      </strong>
                      <span className="mt-1 block text-[11px] leading-[1.45] text-neutral-500">
                        {description}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover/branch:translate-x-1 group-hover/branch:text-[#a80e15]" />
                  </Link>
                ))}
              </div>

              <div className="mt-3 grid items-center gap-3 rounded-md border border-[#e4bd80] bg-white/70 px-5 py-3 sm:grid-cols-[1fr_auto]">
                <Link
                  prefetch={false}
                  className="group/all-branches flex items-center gap-3"
                  href="/branches"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#fff2e8] text-[#b71920]">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span>
                    <strong className="block text-sm font-bold text-neutral-950 group-hover/all-branches:text-[#a80e15]">
                      Explore all branches
                    </strong>
                    <span className="mt-0.5 block text-[11px] text-neutral-500">
                      Browse by state, city or locality.
                    </span>
                  </span>
                </Link>
                <Link
                  prefetch={false}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#a80e15] px-5 text-sm font-bold text-white transition-colors hover:bg-[#800a10]"
                  href="/nearby"
                >
                  <LocateFixed className="h-4 w-4" /> Find Nearest Branch
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MobileBranchesDropdown() {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  return (
    <div>
      <button
        aria-expanded={open}
        className="flex w-full items-center justify-between px-6 py-3 text-left font-semibold hover:bg-[#fff5e6] hover:text-[#9f0d14]"
        onClick={(event) => {
          event.stopPropagation()
          setOpen((current) => {
            const next = !current
            if (next) setMounted(true)
            return next
          })
        }}
        type="button"
      >
        Branches
        <ChevronDown
          className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        className={`grid overflow-hidden bg-[#fff8ef] transition-[grid-template-rows] duration-200 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        onTransitionEnd={(event) => {
          if (event.propertyName === 'grid-template-rows' && !open) setMounted(false)
        }}
      >
        <div className="min-h-0">
          {mounted ? (
            <>
              <Link
                prefetch={false}
                className="flex items-center justify-between bg-[#9f0d14] px-6 py-3 text-sm font-bold text-white"
                href="/branches"
              >
                All Branches
                <ArrowRight className="h-4 w-4" />
              </Link>
              {branchLinks.map(({ href, image, label }) => (
                <Link
                  prefetch={false}
                  className="flex items-center gap-3 px-6 py-2.5 text-sm font-medium text-neutral-700 hover:bg-white hover:text-[#9f0d14]"
                  href={href}
                  key={label}
                >
                  <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full bg-white">
                    <Image
                      alt={`${label} branch location`}
                      className="object-cover"
                      fill
                      sizes="32px"
                      src={image}
                    />
                  </span>
                  <span>{label}</span>
                </Link>
              ))}
              <Link
                prefetch={false}
                className="mx-5 my-3 flex items-center justify-between rounded-lg bg-[#e5ad42] px-4 py-3 text-sm font-bold text-[#5e1115]"
                href="/nearby"
              >
                <span className="flex items-center gap-2">
                  <LocateFixed className="h-4 w-4" /> Find Nearest
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}
