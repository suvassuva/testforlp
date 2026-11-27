'use client'

import { usePathname } from 'next/navigation'

import { normalizeSeoPath } from '@/lib/staticSeoRoutes'

export function DefaultSchema({
  overridePaths,
  schemas,
}: {
  overridePaths: string[]
  schemas: string[]
}) {
  const pathname = usePathname()
  if (pathname && overridePaths.includes(normalizeSeoPath(pathname))) return null

  return schemas.map((schema, index) => (
    <script
      dangerouslySetInnerHTML={{ __html: schema }}
      id={`static-seo-defaults-schema-${index}`}
      key={index}
      type="application/ld+json"
    />
  ))
}
