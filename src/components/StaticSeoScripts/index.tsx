import Script from 'next/script'

import { getStaticSeoEntry, getStaticSeoSchemaOverridePaths } from '@/lib/staticSeo'

import { DefaultSchema } from './DefaultSchema'

function scriptId(path: string, suffix: string) {
  const key = path === '/' ? 'home' : path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')
  return `static-seo-${key || 'defaults'}-${suffix}`
}

function tagKey(path: string, type: string, index: number) {
  return `${scriptId(path, type)}-${index}`
}

function executableScript(value: string) {
  return value.replace(/google-site-verification:\s*google[a-z0-9_-]+\.html/gi, '').trim()
}

export async function StaticSeoScripts({
  path,
  placement = 'all',
}: {
  path: string
  placement?: 'all' | 'head' | 'footer'
}) {
  // Site-wide tags/scripts are rendered once by the frontend root layout.
  // Default schema is suppressed on routes with their own enabled schema.
  const seo = await getStaticSeoEntry(path)
  if (!seo) return null

  const headScript = executableScript(seo.headScript || '')
  const bodyScript = executableScript(seo.bodyScript || '')

  let schemas: string[] = []
  if (seo.schemaMarkup) {
    try {
      const parsed = JSON.parse(seo.schemaMarkup)
      const items = Array.isArray(parsed) ? parsed : [parsed]
      schemas = items.map((item) => JSON.stringify(item).replace(/</g, '\\u003c'))
    } catch {
      schemas = []
    }
  }

  const overridePaths =
    path === '*' && placement !== 'footer' && schemas.length
      ? await getStaticSeoSchemaOverridePaths()
      : []

  return (
    <>
      {placement !== 'footer'
        ? seo.customMetaTags.map((tag, index) => (
            <meta
              content={tag.content}
              httpEquiv={tag.httpEquiv}
              key={tagKey(path, 'meta', index)}
              name={tag.name}
              property={tag.property}
            />
          ))
        : null}
      {placement !== 'footer' ? (
        path === '*' ? (
          <DefaultSchema overridePaths={overridePaths} schemas={schemas} />
        ) : (
          schemas.map((schema, index) => (
            <script
              dangerouslySetInnerHTML={{ __html: schema }}
              id={`${scriptId(path, 'schema')}-${index}`}
              key={`${scriptId(path, 'schema')}-${index}`}
              type="application/ld+json"
            />
          ))
        )
      ) : null}
      {headScript && placement !== 'footer' ? (
        <Script id={scriptId(path, 'head')} strategy="afterInteractive">
          {headScript}
        </Script>
      ) : null}
      {bodyScript && placement !== 'head' ? (
        <Script id={scriptId(path, 'body')} strategy="lazyOnload">
          {bodyScript}
        </Script>
      ) : null}
    </>
  )
}
