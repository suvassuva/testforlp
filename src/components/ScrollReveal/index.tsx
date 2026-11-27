'use client'

import {
  createElement,
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'

type ScrollRevealProps<T extends ElementType = 'div'> = {
  as?: T
  children: ReactNode
  className?: string
  delay?: number
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children' | 'className'>

export function ScrollReveal<T extends ElementType = 'div'>({
  as,
  children,
  className = '',
  delay = 0,
  ...props
}: ScrollRevealProps<T>) {
  const elementRef = useRef<HTMLElement | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setIsVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return

        setIsVisible(true)
        observer.unobserve(entry.target)
      },
      {
        rootMargin: '0px 0px -8% 0px',
        threshold: 0.12,
      },
    )

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return createElement(
    as || 'div',
    {
      ...props,
      className: `${className} transform-gpu transition-transform duration-700 ease-out motion-reduce:transform-none motion-reduce:transition-none ${
        isVisible ? 'translate-y-0' : 'translate-y-7'
      }`,
      ref: elementRef,
      style: {
        ...('style' in props && typeof props.style === 'object' ? props.style : {}),
        transitionDelay: isVisible ? `${Math.min(Math.max(delay, 0), 600)}ms` : '0ms',
      },
    },
    children,
  )
}
