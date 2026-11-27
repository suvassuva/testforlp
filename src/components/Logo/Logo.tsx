import Image from 'next/image'
import React from 'react'

interface Props {
  className?: string
  loading?: 'lazy' | 'eager'
  priority?: 'auto' | 'high' | 'low'
  sizes?: string
}

export const Logo = (props: Props) => {
  const { className, loading = 'lazy', priority = 'low', sizes = '(min-width: 1024px) 166px, 117px' } = props

  return (
    <Image
      alt="Attica Gold Company"
      className={`block h-auto object-contain ${className || 'w-[166px]'}`}
      fetchPriority={priority}
      height={198}
      loading={loading}
      priority={priority === 'high'}
      sizes={sizes}
      src="/attica_logo.png"
      width={624}
    />
  )
}
