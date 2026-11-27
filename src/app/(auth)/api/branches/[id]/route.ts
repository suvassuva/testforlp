import { cookies } from 'next/headers'
import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { hasAdminPermission } from '@/lib/adminPermissions'
import {
  deleteBranchImage,
  discardPreparedBranchImage,
  getBranchImageFilename,
  prepareBranchImage,
  publishBranchImage,
  renameBranchImage,
} from '@/lib/branchImage'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type BranchUpdate = {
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

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function getBranchId(id: string) {
  const branchId = Number.parseInt(id, 10)
  return Number.isInteger(branchId) && branchId > 0 ? branchId : null
}

function stringValue(value: unknown) {
  return String(value ?? '').trim()
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (
    !hasAdminPermission({
      permission: 'branches_edit',
      permissions: session.permissions,
      role: session.role,
    })
  ) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const branchId = getBranchId(id)

  if (!branchId) {
    return NextResponse.json({ message: 'Invalid branch id' }, { status: 400 })
  }

  const contentType = request.headers.get('content-type') || ''
  const formData = contentType.includes('multipart/form-data') ? await request.formData() : null
  const body = formData
    ? (Object.fromEntries(formData.entries()) as BranchUpdate)
    : ((await request.json()) as BranchUpdate)
  const imageFile = formData?.get('image')
  const status = Number(body.status)
  const branchName = stringValue(body.branch_name)
  const latitude = stringValue(body.latitude)
  const longitude = stringValue(body.longitude)
  const newBranchId = stringValue(body.branch_id)

  if (![0, 1].includes(status)) {
    return NextResponse.json({ message: 'Invalid branch status' }, { status: 400 })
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

  if (!newBranchId || !branchName) {
    return NextResponse.json({ message: 'Branch ID and Branch Name are required' }, { status: 400 })
  }

  const currentBranch = await pool.query<{ image: string | null }>(
    'SELECT image FROM public.branches WHERE id = $1',
    [branchId],
  )
  const oldImageFilename = currentBranch.rows[0]?.image

  if (!currentBranch.rows[0]) {
    return NextResponse.json({ message: 'Branch not found' }, { status: 404 })
  }

  let preparedImage: Awaited<ReturnType<typeof prepareBranchImage>> | null = null
  let imageFilename: string

  try {
    imageFilename = getBranchImageFilename(newBranchId)
    if (imageFile instanceof File && imageFile.size > 0) {
      preparedImage = await prepareBranchImage(imageFile, newBranchId)
    }
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Invalid branch image' },
      { status: 400 },
    )
  }

  const result = await pool
    .query(
      `UPDATE public.branches
     SET branch_id = $1,
         branch_name = $2,
         branch_slug = $3,
         "meta-title" = $4,
         "meta-keyword" = $5,
         "meta-description" = $6,
         addressline = $7,
         area = $8,
         city = $9,
         state = $10,
         pincode = $11,
         timings = $12,
         latitude = $13,
         longitude = $14,
         url = $15,
         status = $16,
         image = $17
     WHERE id = $18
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
        newBranchId,
        branchName,
        stringValue(body.branch_slug),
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
        branchId,
      ],
    )
    .catch(async (error) => {
      await discardPreparedBranchImage(preparedImage?.temporaryPath)
      throw error
    })

  const branch = result.rows[0]

  if (!branch) {
    await discardPreparedBranchImage(preparedImage?.temporaryPath)
    return NextResponse.json({ message: 'Branch not found' }, { status: 404 })
  }

  try {
    if (preparedImage) {
      await publishBranchImage(preparedImage.temporaryPath, preparedImage.filename)
      if (oldImageFilename && oldImageFilename !== imageFilename) {
        await deleteBranchImage(oldImageFilename)
      }
    } else if (oldImageFilename && oldImageFilename !== imageFilename) {
      await renameBranchImage(oldImageFilename, imageFilename)
    }
  } catch (_error) {
    await discardPreparedBranchImage(preparedImage?.temporaryPath)
    return NextResponse.json(
      { message: 'Branch updated, but its image could not be replaced' },
      { status: 500 },
    )
  }

  revalidateTag('pages-sitemap', 'max')

  return NextResponse.json({ ...branch, image_version: Date.now() })
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (
    !hasAdminPermission({
      permission: 'branches_delete',
      permissions: session.permissions,
      role: session.role,
    })
  ) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const branchId = getBranchId(id)

  if (!branchId) {
    return NextResponse.json({ message: 'Invalid branch id' }, { status: 400 })
  }

  const result = await pool.query('DELETE FROM public.branches WHERE id = $1 RETURNING id', [
    branchId,
  ])

  if (!result.rows[0]) {
    return NextResponse.json({ message: 'Branch not found' }, { status: 404 })
  }

  revalidateTag('pages-sitemap', 'max')

  return NextResponse.json({ id: branchId })
}
