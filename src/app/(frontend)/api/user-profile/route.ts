import { randomUUID } from 'crypto'
import { mkdir, unlink, writeFile } from 'fs/promises'
import path from 'path'

import { cookies } from 'next/headers'
import { NextRequest } from 'next/server'

import {
  createUserSessionCookie,
  getUserProfile,
  parseUserSessionCookie,
  updateUserProfile,
  USER_SESSION_COOKIE,
} from '@/lib/adminAuth'
import { redirectToPath } from '@/utilities/redirectToPath'

const allowedMimeTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])
const maximumFileSize = 5 * 1024 * 1024

function getUserUploadDirectory() {
  return path.join(process.cwd(), 'public', 'users')
}

function getLocalUserImagePath(image: string | null | undefined) {
  if (!image?.startsWith('/users/')) {
    return null
  }

  const fileName = image.slice('/users/'.length)

  if (!fileName || fileName.includes('/') || fileName.includes('\\')) {
    return null
  }

  return path.join(getUserUploadDirectory(), fileName)
}

async function deleteUserImage(image: string | null | undefined) {
  const imagePath = getLocalUserImagePath(image)

  if (!imagePath) {
    return
  }

  try {
    await unlink(imagePath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      console.warn(`Could not delete old profile image: ${imagePath}`, error)
    }
  }
}

async function saveUserImage(file: File) {
  if (!allowedMimeTypes.has(file.type) || file.size > maximumFileSize) {
    return null
  }

  const extension = allowedMimeTypes.get(file.type)
  const fileName = `${Date.now()}-${randomUUID()}.${extension}`
  const uploadDirectory = getUserUploadDirectory()
  const uploadPath = path.join(uploadDirectory, fileName)

  await mkdir(uploadDirectory, { recursive: true })
  await writeFile(uploadPath, Buffer.from(await file.arrayBuffer()))

  return `/users/${fileName}`
}

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const session = parseUserSessionCookie(cookieStore.get(USER_SESSION_COOKIE)?.value)

  if (!session) {
    return redirectToPath('/login')
  }

  const formData = await request.formData()
  const imageFile = formData.get('image')
  const existingUser = await getUserProfile(session.id)

  if (!existingUser) {
    return redirectToPath('/login')
  }

  let image = existingUser.image || ''
  let savedImage = ''

  if (imageFile instanceof File && imageFile.size > 0) {
    savedImage = (await saveUserImage(imageFile)) || ''

    if (!savedImage) {
      return redirectToPath('/profile?status=upload')
    }

    image = savedImage
  }

  const result = await updateUserProfile({
    address: String(formData.get('address') || ''),
    image,
    name: String(formData.get('name') || ''),
    phone: String(formData.get('phone') || ''),
    userId: session.id,
  })

  if ('error' in result) {
    await deleteUserImage(savedImage)

    return redirectToPath(`/profile?status=${result.error}`)
  }

  if (savedImage && savedImage !== existingUser.image) {
    await deleteUserImage(existingUser.image)
  }

  const updatedUser = await getUserProfile(session.id)
  const response = redirectToPath('/profile?status=saved')

  if (updatedUser) {
    response.cookies.set({
      name: USER_SESSION_COOKIE,
      value: createUserSessionCookie(updatedUser),
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8,
    })
  }

  return response
}
