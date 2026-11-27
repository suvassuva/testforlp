import { revalidateTag } from 'next/cache'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import {
  listStaticSeoEntries,
  saveStaticSeoEntry,
  type StaticSeoInput,
  type StaticSeoLinkTag,
  type StaticSeoMetaTag,
} from '@/lib/staticSeo'
import { normalizeSeoPath } from '@/lib/staticSeoRoutes'

export const dynamic = 'force-dynamic'

async function isAuthenticated() {
  const cookieStore = await cookies()
  return Boolean(parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))
}

function text(value: unknown, maxLength: number) {
  return String(value ?? '')
    .trim()
    .slice(0, maxLength)
}

function boolean(value: unknown, fallback = false) {
  return typeof value === 'boolean' ? value : fallback
}

function parseJsonObject(value: unknown) {
  if (typeof value !== 'string' || !value.trim()) return {}
  const parsed = JSON.parse(value)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Custom meta must be a JSON object.')
  }
  for (const [key, item] of Object.entries(parsed)) {
    const valid =
      typeof item === 'string' ||
      typeof item === 'number' ||
      (Array.isArray(item) && item.every((part) => typeof part === 'string'))
    if (!key.trim() || !valid) {
      throw new Error('Custom meta values must be text, numbers, or arrays of text.')
    }
  }
  return parsed as Record<string, string | number | string[]>
}

function parseJsonArray(value: unknown, label: string) {
  if (typeof value !== 'string' || !value.trim()) return []
  const parsed = JSON.parse(value)
  if (!Array.isArray(parsed)) throw new Error(`${label} must be a JSON array.`)
  return parsed
}

function parseCustomMetaTags(value: unknown): StaticSeoMetaTag[] {
  return parseJsonArray(value, 'Custom meta tags').map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Custom meta tag ${index + 1} must be an object.`)
    }
    const tag = item as Record<string, unknown>
    const content = text(tag.content, 2000)
    const name = text(tag.name, 200)
    const property = text(tag.property, 200)
    const httpEquiv = text(tag.httpEquiv, 200)
    if (!content || (!name && !property && !httpEquiv)) {
      throw new Error(`Custom meta tag ${index + 1} requires content and name, property, or httpEquiv.`)
    }
    return {
      content,
      ...(httpEquiv ? { httpEquiv } : {}),
      ...(name ? { name } : {}),
      ...(property ? { property } : {}),
    }
  })
}

function parseCustomLinkTags(value: unknown): StaticSeoLinkTag[] {
  return parseJsonArray(value, 'Custom link tags').map((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error(`Custom link tag ${index + 1} must be an object.`)
    }
    const tag = item as Record<string, unknown>
    const href = text(tag.href, 2000)
    const rel = text(tag.rel, 100)
    if (!href || !rel) throw new Error(`Custom link tag ${index + 1} requires rel and href.`)
    return {
      href,
      rel,
      ...(text(tag.as, 100) ? { as: text(tag.as, 100) } : {}),
      ...(text(tag.crossOrigin, 100) ? { crossOrigin: text(tag.crossOrigin, 100) } : {}),
      ...(text(tag.hrefLang, 100) ? { hrefLang: text(tag.hrefLang, 100) } : {}),
      ...(text(tag.media, 300) ? { media: text(tag.media, 300) } : {}),
      ...(text(tag.sizes, 100) ? { sizes: text(tag.sizes, 100) } : {}),
      ...(text(tag.title, 300) ? { title: text(tag.title, 300) } : {}),
      ...(text(tag.type, 100) ? { type: text(tag.type, 100) } : {}),
    }
  })
}

function validateScript(value: unknown, field: string) {
  const script = text(value, 100_000)
  if (/<\/script/i.test(script)) {
    throw new Error(`${field} must contain JavaScript only, without a closing script tag.`)
  }
  return script
}

function validateSchema(value: unknown) {
  const schema = text(value, 250_000)
  if (!schema) return ''
  const parsed = JSON.parse(schema)
  if (!parsed || (typeof parsed !== 'object' && !Array.isArray(parsed))) {
    throw new Error('JSON-LD must be a JSON object or array.')
  }
  return JSON.stringify(parsed, null, 2)
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  try {
    return NextResponse.json({ entries: await listStaticSeoEntries() })
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Could not load SEO settings.' },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const path = normalizeSeoPath(text(body.path, 500))
    const label = text(body.label, 160)
    if (!path || !label) {
      return NextResponse.json(
        { message: 'A valid non-blog path and page label are required.' },
        { status: 422 },
      )
    }

    const canonicalUrl = text(body.canonicalUrl, 2000)
    if (canonicalUrl && !/^https:\/\//i.test(canonicalUrl)) {
      return NextResponse.json(
        { message: 'Canonical URL must be an absolute HTTPS URL.' },
        { status: 422 },
      )
    }

    for (const [field, value] of [
      ['Open Graph image', body.openGraphImage],
      ['Twitter image', body.twitterImage],
    ] as const) {
      const url = text(value, 2000)
      if (url && !/^https:\/\//i.test(url) && !url.startsWith('/')) {
        return NextResponse.json(
          { message: `${field} must be an HTTPS URL or a root-relative path.` },
          { status: 422 },
        )
      }
    }

    const input: StaticSeoInput = {
      bodyScript: validateScript(body.bodyScript, 'Body script'),
      articleModifiedTime: text(body.articleModifiedTime, 100),
      articlePublishedTime: text(body.articlePublishedTime, 100),
      canonicalUrl,
      customLinkTags: parseCustomLinkTags(body.customLinkTags),
      customMeta: parseJsonObject(body.customMeta),
      customMetaTags: parseCustomMetaTags(body.customMetaTags),
      description: text(body.description, 1000),
      enabled: boolean(body.enabled, true),
      headScript: validateScript(body.headScript, 'Head script'),
      keywords: text(body.keywords, 3000),
      label,
      metaTitle: text(body.metaTitle, 500),
      noArchive: boolean(body.noArchive),
      noImageIndex: boolean(body.noImageIndex),
      noSnippet: boolean(body.noSnippet),
      openGraphDescription: text(body.openGraphDescription, 1000),
      openGraphImage: text(body.openGraphImage, 2000),
      openGraphImageAlt: text(body.openGraphImageAlt, 500),
      openGraphImageHeight:
        Number.isInteger(Number(body.openGraphImageHeight)) && Number(body.openGraphImageHeight) > 0
          ? Number(body.openGraphImageHeight)
          : null,
      openGraphImageType: text(body.openGraphImageType, 100),
      openGraphLocale: text(body.openGraphLocale, 100),
      openGraphSiteName: text(body.openGraphSiteName, 200),
      openGraphImageWidth:
        Number.isInteger(Number(body.openGraphImageWidth)) && Number(body.openGraphImageWidth) > 0
          ? Number(body.openGraphImageWidth)
          : null,
      openGraphTitle: text(body.openGraphTitle, 500),
      openGraphType: text(body.openGraphType, 100),
      openGraphUpdatedTime: text(body.openGraphUpdatedTime, 100),
      path,
      robotsContent: text(body.robotsContent, 500),
      robotsFollow: boolean(body.robotsFollow, true),
      robotsIndex: boolean(body.robotsIndex, true),
      schemaMarkup: validateSchema(body.schemaMarkup),
      twitterDescription: text(body.twitterDescription, 1000),
      twitterData1: text(body.twitterData1, 200),
      twitterImage: text(body.twitterImage, 2000),
      twitterLabel1: text(body.twitterLabel1, 200),
      twitterTitle: text(body.twitterTitle, 500),
    }

    const entry = await saveStaticSeoEntry(input)
    revalidateTag('static-seo', 'max')
    return NextResponse.json({ entry, message: 'SEO settings saved.' })
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Could not save SEO settings.' },
      { status: 422 },
    )
  }
}
