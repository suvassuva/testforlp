import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { createBlogMedia } from '@/lib/blogReview'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maximumFileSize = 10 * 1024 * 1024

export async function POST(request: Request) {
  const cookieStore = await cookies()
  if (!parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return NextResponse.json({ message: 'Authentication required.' }, { status: 401 })
  }

  try {
    const form = await request.formData()
    const file = form.get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ message: 'Choose an Open Graph image.' }, { status: 422 })
    }
    if (!allowedMimeTypes.has(file.type)) {
      return NextResponse.json(
        { message: 'The Open Graph image must be a JPG, PNG, or WebP file.' },
        { status: 422 },
      )
    }
    if (file.size > maximumFileSize) {
      return NextResponse.json(
        { message: 'The Open Graph image must be 10 MB or smaller.' },
        { status: 422 },
      )
    }

    const altValue = form.get('alt')
    const alt = typeof altValue === 'string' ? altValue.trim().slice(0, 255) : ''
    const media = await createBlogMedia({
      alt,
      caption: '',
      description: 'Open Graph image uploaded from the static-page SEO control center.',
      file,
    })

    return NextResponse.json(
      {
        image: {
          alt,
          height: media.ogHeight,
          mimeType: media.ogMimeType,
          url: media.ogUrl,
          width: media.ogWidth,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : 'Could not upload the Open Graph image.',
      },
      { status: 500 },
    )
  }
}
