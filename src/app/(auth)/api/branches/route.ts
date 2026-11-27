import { cookies } from 'next/headers'
import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import {
  discardPreparedBranchImage,
  getBranchImageFilename,
  prepareBranchImage,
  publishBranchImage,
} from '@/lib/branchImage'
import { toBranchSlug } from '@/lib/branchSlug'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type BranchCreate = {
  addressline?: unknown
  area?: unknown
  branch_id?: unknown
  branch_name?: unknown
  branch_slug?: unknown
  city?: unknown
  latitude?: unknown
  longitude?: unknown
  meta_description?: unknown
  meta_keyword?: unknown
  meta_title?: unknown
  pincode?: unknown
  state?: unknown
  status?: unknown
  timings?: unknown
  url?: unknown
}

function stringValue(value: unknown) {
  return String(value ?? '').trim()
}

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const contentType = request.headers.get('content-type') || ''
  const formData = contentType.includes('multipart/form-data') ? await request.formData() : null
  const body = formData
    ? (Object.fromEntries(formData.entries()) as BranchCreate)
    : ((await request.json()) as BranchCreate)
  const imageFile = formData?.get('image')
  const status = Number(body.status)

  if (![0, 1].includes(status)) {
    return NextResponse.json({ message: 'Invalid branch status' }, { status: 400 })
  }

  const branchId = stringValue(body.branch_id)
  const branchName = stringValue(body.branch_name)
  const branchSlug = toBranchSlug(stringValue(body.branch_slug) || branchName)
  const latitude = stringValue(body.latitude)
  const longitude = stringValue(body.longitude)

  if (!branchId || !branchName) {
    return NextResponse.json({ message: 'Branch ID and Branch Name are required' }, { status: 400 })
  }

  if (
    latitude &&
    (!Number.isFinite(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90)
  ) {
    return NextResponse.json({ message: 'Latitude must be between -90 and 90' }, { status: 400 })
  }

  if (
    longitude &&
    (!Number.isFinite(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180)
  ) {
    return NextResponse.json({ message: 'Longitude must be between -180 and 180' }, { status: 400 })
  }

  let preparedImage: Awaited<ReturnType<typeof prepareBranchImage>> | null = null
  let imageFilename: string

  try {
    imageFilename = getBranchImageFilename(branchId)
    if (imageFile instanceof File && imageFile.size > 0) {
      preparedImage = await prepareBranchImage(imageFile, branchId)
    }
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Invalid branch image' },
      { status: 400 },
    )
  }

  const result = await pool
    .query(
      `WITH next_id AS (
       SELECT COALESCE(MAX(id), 0) + 1 AS id FROM public.branches
     )
     INSERT INTO public.branches (
       id,
       branch_id,
       branch_name,
       branch_slug,
       "meta-title",
       "meta-keyword",
       "meta-description",
       addressline,
       area,
       city,
       state,
       pincode,
       timings,
       latitude,
       longitude,
       url,
       status,
       image
     )
     SELECT
       next_id.id,
       $1,
       $2,
       $3,
       $4,
       $5,
       $6,
       $7,
       $8,
       $9,
       $10,
       $11,
       $12,
       $13,
       $14,
       $15,
       $16,
       $17
     FROM next_id
     RETURNING
       id,
       branch_id,
       COALESCE(image, '') AS image,
       COALESCE(branch_name, '') AS branch_name,
       COALESCE(branch_slug, '') AS branch_slug,
       COALESCE("meta-title", '') AS meta_title,
       COALESCE("meta-keyword", '') AS meta_keyword,
       COALESCE("meta-description", '') AS meta_description,
       addressline,
       area,
       city,
       state,
       pincode,
       COALESCE(timings, '') AS timings,
       COALESCE(latitude, '') AS latitude,
       COALESCE(longitude, '') AS longitude,
       COALESCE(url, '') AS url,
       status`,
      [
        branchId,
        branchName,
        branchSlug,
        stringValue(body.meta_title),
        stringValue(body.meta_keyword),
        stringValue(body.meta_description),
        stringValue(body.addressline),
        stringValue(body.area),
        stringValue(body.city),
        stringValue(body.state),
        stringValue(body.pincode),
        stringValue(body.timings),
        latitude,
        longitude,
        stringValue(body.url),
        status,
        imageFilename,
      ],
    )
    .catch(async (error) => {
      await discardPreparedBranchImage(preparedImage?.temporaryPath)
      throw error
    })

  try {
    if (preparedImage) {
      await publishBranchImage(preparedImage.temporaryPath, preparedImage.filename)
    }
  } catch (_error) {
    await discardPreparedBranchImage(preparedImage?.temporaryPath)
    return NextResponse.json(
      { message: 'Branch saved, but its image could not be stored' },
      { status: 500 },
    )
  }

  revalidateTag('pages-sitemap', 'max')

  return NextResponse.json({ ...result.rows[0], image_version: Date.now() }, { status: 201 })
}
