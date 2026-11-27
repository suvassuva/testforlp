'use client'

import Script from 'next/script'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { AISENSY_SCRIPT_URL, AISENSY_WIDGET_ID } from '@/lib/whatsapp'

const ATTICA_PHONE_NUMBER = '+918880300300'
const ATTICA_LOGO_URL = '/wp-content/uploads/2025/12/dsda-1-1.png'
const AISENSY_CONTAINER_ID = 'df-btn-cont'

export function WhatsAppWidget() {
  const pathname = usePathname()
  const isLandingPage = pathname === '/lp' || pathname.startsWith('/lp/')

  useEffect(() => {
    let positioned = false

    const positionWidget = () => {
      const container = document.getElementById(AISENSY_CONTAINER_ID)
      const button = container?.querySelector<HTMLElement>('.df-btn')
      if (!container || !button) return false

      if (isLandingPage) {
        if (container.style.display !== 'none') {
          container.style.setProperty('display', 'none', 'important')
        }
        return true
      }

      const brandImage = container.querySelector<HTMLImageElement>('.df-brand-img img')
      if (brandImage && brandImage.src !== ATTICA_LOGO_URL) {
        brandImage.alt = 'Attica Gold Company'
        brandImage.src = ATTICA_LOGO_URL
        brandImage.style.borderRadius = '0'
        brandImage.style.objectFit = 'contain'
      }

      if (container.style.display === 'none') container.style.removeProperty('display')
      if (container.parentElement !== document.body) document.body.appendChild(container)
      if (container.style.width) container.style.removeProperty('width')
      if (button.style.position) button.style.removeProperty('position')
      if (button.style.inset) button.style.removeProperty('inset')
      if (button.style.alignItems) button.style.removeProperty('align-items')
      if (button.style.zIndex) button.style.removeProperty('z-index')

      return true
    }

    positioned = positionWidget()

    let rafId = 0
    const schedulePositionWidget = () => {
      if (positioned || rafId) return
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        positioned = positionWidget()
      })
    }

    const observer = new MutationObserver((mutations) => {
      if (positioned) return
      const widgetMayHaveMounted = mutations.some((mutation) =>
        Array.from(mutation.addedNodes).some(
          (node) => node instanceof Element && node.id === AISENSY_CONTAINER_ID,
        ),
      )
      if (widgetMayHaveMounted) schedulePositionWidget()
    })
    observer.observe(document.body, { childList: true })

    return () => {
      observer.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [isLandingPage, pathname])

  return (
    <>
      {!isLandingPage ? (
        <Script
          id="aisensy-wa-widget"
          src={AISENSY_SCRIPT_URL}
          strategy="lazyOnload"
          type="text/javascript"
          widget-id={AISENSY_WIDGET_ID}
        />
      ) : null}

      {!isLandingPage ? <AtticaCallButton variant="floating" /> : null}
    </>
  )
}

export function AtticaCallButton({ variant }: { variant: 'floating' | 'inline' }) {
  return (
    <a
      aria-label="Call Attica Gold Company at +91 8880 300 300"
      className={
        variant === 'floating'
          ? 'fixed bottom-[92px] right-[30px] z-[60] inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#c90000] text-white shadow-[0_8px_28px_rgba(0,0,0,0.28)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#a90000] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#c90000]/40 sm:w-auto sm:gap-2 sm:px-4'
          : 'inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#c90000] px-4 text-white shadow-md transition hover:bg-[#a90000] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#c90000]/30'
      }
      href={`tel:${ATTICA_PHONE_NUMBER}`}
    >
      <PhoneIcon />
      <span
        className={
          variant === 'floating'
            ? 'hidden text-xs font-semibold sm:inline'
            : 'text-xs font-semibold'
        }
      >
        +91 8880 300 300
      </span>
    </a>
  )
}

function PhoneIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.8a2 2 0 0 1-.45 2.11L8.07 9.9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.32 1.84.55 2.8.68A2 2 0 0 1 22 16.92z" />
    </svg>
  )
}
