import { randomUUID } from 'crypto'
import { mkdir, readFile, writeFile } from 'fs/promises'
import path from 'path'

// KYC documents are identity documents. They must never live under public/,
// which Next.js serves to anyone. They are stored in a private directory and
// streamed only through the admin-authenticated /api/orders/kyc/[file] route.
export const KYC_MAX_BYTES = 5 * 1024 * 1024

const KYC_FILE_PATTERN = /^(kyc-\d{10,16}-[a-z0-9]{4,16}|[0-9a-f-]{36})\.(jpg|jpeg|png|pdf)$/i

const kycTypes = [
  { ext: 'jpg', mime: 'image/jpeg', magic: [0xff, 0xd8, 0xff] },
  { ext: 'png', mime: 'image/png', magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { ext: 'pdf', mime: 'application/pdf', magic: [0x25, 0x50, 0x44, 0x46, 0x2d] },
] as const

export function getKycStorageDir() {
  return process.env.KYC_STORAGE_DIR?.trim() || path.join(process.cwd(), 'private', 'ekyc')
}

function detectKycType(bytes: Buffer) {
  return kycTypes.find(({ magic }) => magic.every((byte, index) => bytes[index] === byte)) || null
}

export async function storeKycDocument(file: File) {
  if (!file.size) return ''

  if (file.size > KYC_MAX_BYTES) {
    throw new Error('KYC document must be 5 MB or smaller.')
  }

  const bytes = Buffer.from(await file.arrayBuffer())
  const type = detectKycType(bytes)

  if (!type) {
    throw new Error('KYC document must be a JPG, PNG or PDF file.')
  }

  const fileName = `${randomUUID()}.${type.ext}`
  const directory = getKycStorageDir()

  await mkdir(directory, { recursive: true, mode: 0o700 })
  await writeFile(path.join(directory, fileName), bytes, { mode: 0o600 })

  return kycDocumentUrl(fileName)
}

export function kycDocumentUrl(fileName: string) {
  return `/api/orders/kyc/${encodeURIComponent(fileName)}`
}

// Orders created before this change stored "/ekyc/<file>". Map them to the
// protected route so the admin dashboard keeps showing them.
export function toProtectedKycUrl(storedPath: string) {
  if (!storedPath) return ''
  if (storedPath.startsWith('/api/orders/kyc/')) return storedPath

  const fileName = path.basename(storedPath)
  return KYC_FILE_PATTERN.test(fileName) ? kycDocumentUrl(fileName) : ''
}

export async function readKycDocument(fileName: string) {
  if (!KYC_FILE_PATTERN.test(fileName)) return null

  try {
    const bytes = await readFile(path.join(getKycStorageDir(), fileName))
    const type = detectKycType(bytes)

    return type ? { bytes, mime: type.mime } : null
  } catch {
    return null
  }
}
