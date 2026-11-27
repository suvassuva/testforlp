import { randomUUID } from 'crypto'

const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp'])
const maximumFileSize = 5 * 1024 * 1024

export type StoredProductImage = {
  contentType: string
  data: Buffer
  path: string
}

export async function prepareProductImage(file: File): Promise<StoredProductImage> {
  if (!allowedMimeTypes.has(file.type)) {
    throw new Error('Product image must be a JPG, PNG, or WebP file')
  }

  if (file.size > maximumFileSize) {
    throw new Error('Product image must be 5 MB or smaller')
  }

  return {
    contentType: file.type,
    data: Buffer.from(await file.arrayBuffer()),
    path: `/api/product-images/${randomUUID()}`,
  }
}
