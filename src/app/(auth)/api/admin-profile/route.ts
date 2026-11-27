import { randomUUID } from 'crypto'
import { mkdir, unlink, writeFile } from 'fs/promises'
import path from 'path'

import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'

import {
  ADMIN_SESSION_COOKIE,
  createAdminSessionCookie,
  getAdminProfile,
  parseAdminSessionCookie,
  updateAdminProfile,
} from '@/lib/adminAuth'
import { ADMIN_SESSION_MAX_AGE_SECONDS, isTrustedAdminMutation } from '@/lib/adminSecurity'
import { redirectToPath } from '@/utilities/redirectToPath'

const allowedMimeTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])
const maximumFileSize = 5 * 1024 * 1024

function getAdminUploadDirectory() {
  return path.join(process.cwd(), 'public', 'admin')
}

function getLocalAdminImagePath(image: string | null | undefined) {
  if (!image?.startsWith('/admin/')) {
    return null
  }

  const fileName = image.slice('/admin/'.length)

  if (!fileName || fileName.includes('/') || fileName.includes('\\')) {
    return null
  }

  return path.join(getAdminUploadDirectory(), fileName)
}

async function deleteAdminImage(image: string | null | undefined) {
  const imagePath = getLocalAdminImagePath(image)

  if (!imagePath) {
    return
  }

  try {
    await unlink(imagePath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn(`Could not delete old admin profile image: ${imagePath}`, error)
    }
  }
}

async function saveAdminImage(file: File) {
  if (!allowedMimeTypes.has(file.type) || file.size > maximumFileSize) {
    return null
  }

  const extension = allowedMimeTypes.get(file.type)
  const fileName = `${Date.now()}-${randomUUID()}.${extension}`
  const uploadDirectory = getAdminUploadDirectory()
  const uploadPath = path.join(uploadDirectory, fileName)

  await mkdir(uploadDirectory, { recursive: true })
  await writeFile(uploadPath, Buffer.from(await file.arrayBuffer()))

  return `/admin/${fileName}`
}

export async function POST(request: NextRequest) {
  if (!isTrustedAdminMutation(request)) {
    return new Response('Forbidden', { status: 403 })
  }

  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return redirectToPath('/auth/login')
  }

  const formData = await request.formData()
  const imageFile = formData.get('image')
  const existingAdmin = await getAdminProfile(session.id)

  if (!existingAdmin) {
    return redirectToPath('/auth/login')
  }

  let image = existingAdmin.image || ''
  let savedImage = ''

  if (imageFile instanceof File && imageFile.size > 0) {
    savedImage = (await saveAdminImage(imageFile)) || ''

    if (!savedImage) {
      return redirectToPath('/admin/profile?status=upload')
    }

    image = savedImage
  }

  const result = await updateAdminProfile({
    address: String(formData.get('address') || ''),
    adminId: session.id,
    email: String(formData.get('email') || ''),
    image,
    name: String(formData.get('name') || ''),
    phone: String(formData.get('phone') || ''),
  })

  if ('error' in result) {
    await deleteAdminImage(savedImage)

    return redirectToPath(`/admin/profile?status=${result.error}`)
  }

  if (savedImage && savedImage !== existingAdmin.image) {
    await deleteAdminImage(existingAdmin.image)
  }

  const response = redirectToPath('/admin/profile?status=saved')

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: createAdminSessionCookie(result.admin),
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ADMIN_SESSION_MAX_AGE_SECONDS,
    priority: 'high',
  })

  return response
}
