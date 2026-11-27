import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { getBranchImageFilename } from '@/lib/branchImage'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const branchImageDirectory = path.join(process.cwd(), 'public', 'images', 'branches')

export async function GET(_request: Request, { params }: { params: Promise<{ branchId: string }> }) {
  const { branchId: encodedBranchId } = await params
  let branchId: string

  try {
    branchId = decodeURIComponent(encodedBranchId)
  } catch {
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }

  if (
    !branchId ||
    branchId === '.' ||
    branchId === '..' ||
    branchId !== path.basename(branchId) ||
    branchId.includes('\0')
  ) {
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }

  let filename: string

  try {
    filename = getBranchImageFilename(branchId)
  } catch {
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }

  try {
    const image = await readFile(path.join(branchImageDirectory, filename))

    return new Response(new Uint8Array(image), {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'image/webp',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }
}
