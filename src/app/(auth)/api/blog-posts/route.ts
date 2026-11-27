import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import {
  DuplicateBlogSlugError,
  getReviewableBlogData,
  publishReviewedBlog,
} from '@/lib/blogReview'
import { GoogleSheetsError } from '@/lib/googleSheets'

export const dynamic = 'force-dynamic'

async function isAuthenticated() {
  const cookieStore = await cookies()
  return Boolean(parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))
}

function errorResponse(error: unknown) {
  if (error instanceof DuplicateBlogSlugError) {
    return NextResponse.json({ existingPost: error.post, message: error.message }, { status: 409 })
  }

  console.error('[blog-posts] request failed', error)

  if (error instanceof GoogleSheetsError) {
    return NextResponse.json({ message: error.message }, { status: error.status })
  }

  return NextResponse.json(
    { message: error instanceof Error ? error.message : 'The blog request failed.' },
    { status: 500 },
  )
}

export async function GET() {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  try {
    return NextResponse.json(await getReviewableBlogData())
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const requiredStrings = [
      'canonical',
      'content',
      'excerpt',
      'focusKeywords',
      'metaDescription',
      'metaTitle',
      'schemaMarkupNotes',
      'sourceId',
      'slug',
      'title',
    ] as const

    for (const field of requiredStrings) {
      if (typeof body[field] !== 'string') {
        return NextResponse.json({ message: `${field} must be text.` }, { status: 422 })
      }
    }

    if (body.status !== 'draft' && body.status !== 'published') {
      return NextResponse.json({ message: 'Status must be draft or published.' }, { status: 422 })
    }
    if (
      body.imageAlt !== undefined &&
      (typeof body.imageAlt !== 'string' || body.imageAlt.length > 255)
    ) {
      return NextResponse.json(
        { message: 'Image alt text must be text with no more than 255 characters.' },
        { status: 422 },
      )
    }
    if (
      body.heroImageId !== null &&
      body.heroImageId !== undefined &&
      (typeof body.heroImageId !== 'number' || !Number.isInteger(body.heroImageId))
    ) {
      return NextResponse.json({ message: 'heroImageId must be a media id.' }, { status: 422 })
    }

    if ((body.content as string).length > 2_000_000) {
      return NextResponse.json({ message: 'Article content is too large.' }, { status: 422 })
    }

    const faqSetIds = Array.isArray(body.faqSetIds)
      ? [...new Set(body.faqSetIds.map(Number))]
      : null
    if (
      !faqSetIds ||
      faqSetIds.length > 10 ||
      faqSetIds.some((id) => !Number.isInteger(id) || id < 1)
    ) {
      return NextResponse.json(
        { message: 'faqSetIds must contain no more than 10 valid FAQ set IDs.' },
        { status: 422 },
      )
    }

    const post = await publishReviewedBlog({
      canonical: body.canonical as string,
      content: body.content as string,
      excerpt: body.excerpt as string,
      focusKeywords: body.focusKeywords as string,
      faqSetIds,
      heroImageId: (body.heroImageId as number | null | undefined) ?? null,
      imageAlt: body.imageAlt as string | undefined,
      metaDescription: body.metaDescription as string,
      metaTitle: body.metaTitle as string,
      schemaMarkupNotes: body.schemaMarkupNotes as string,
      sourceId: body.sourceId as string,
      slug: body.slug as string,
      status: body.status,
      title: body.title as string,
    })

    return NextResponse.json(
      {
        message: body.status === 'published' ? 'Blog post published.' : 'Blog draft created.',
        post,
      },
      { status: 201 },
    )
  } catch (error) {
    return errorResponse(error)
  }
}
