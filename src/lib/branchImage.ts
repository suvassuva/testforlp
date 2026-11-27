import 'server-only'

import { randomUUID } from 'node:crypto'
import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'

import sharp from 'sharp'

export const MAX_BRANCH_IMAGE_SIZE = 10 * 1024 * 1024

const branchImageDirectory = path.join(process.cwd(), 'public', 'images', 'branches')

export function getBranchImageFilename(branchId: string) {
  const normalizedBranchId = branchId.trim().toLowerCase()

  if (
    !normalizedBranchId ||
    normalizedBranchId === '.' ||
    normalizedBranchId === '..' ||
    normalizedBranchId.includes('/') ||
    normalizedBranchId.includes('\\')
  ) {
    throw new Error('Branch ID cannot contain path characters')
  }

  return `${normalizedBranchId}.webp`
}

export async function prepareBranchImage(file: File, branchId: string) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files can be uploaded')
  }

  if (file.size > MAX_BRANCH_IMAGE_SIZE) {
    throw new Error('Branch image must be 10 MB or smaller')
  }

  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { failOn: 'error' })
    const metadata = await image.metadata()

    if (!metadata.format || !metadata.width || !metadata.height) {
      throw new Error('Invalid image')
    }

    const contents = await image.rotate().webp({ effort: 4, quality: 85 }).toBuffer()

    await mkdir(branchImageDirectory, { recursive: true })

    const filename = getBranchImageFilename(branchId)
    const temporaryPath = path.join(branchImageDirectory, `.${filename}.${randomUUID()}.tmp`)
    await writeFile(temporaryPath, contents)

    return { filename, temporaryPath }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Branch image')) throw error
    throw new Error('The uploaded file is not a valid image')
  }
}

export async function publishBranchImage(temporaryPath: string, filename: string) {
  await rename(temporaryPath, path.join(branchImageDirectory, filename))
}

export async function deleteBranchImage(filename: string | null | undefined) {
  if (!filename || path.basename(filename) !== filename) return

  await unlink(path.join(branchImageDirectory, filename)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error
  })
}

export async function renameBranchImage(oldFilename: string, newFilename: string) {
  if (path.basename(oldFilename) !== oldFilename || path.basename(newFilename) !== newFilename)
    return

  await rename(
    path.join(branchImageDirectory, oldFilename),
    path.join(branchImageDirectory, newFilename),
  ).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error
  })
}

export async function discardPreparedBranchImage(temporaryPath: string | undefined) {
  if (!temporaryPath) return
  await unlink(temporaryPath).catch(() => undefined)
}
