import { Pool } from 'pg'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const imageKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params

  if (!imageKeyPattern.test(key)) {
    return new Response('Not found', { status: 404 })
  }

  const imagePath = `/api/product-images/${key}`
  const result = await pool.query<{ image_data: Buffer; image_mime_type: string }>(
    `SELECT image_data, image_mime_type
     FROM public.product
     WHERE image = $1 AND image_data IS NOT NULL
     LIMIT 1`,
    [imagePath],
  )
  const image = result.rows[0]

  if (!image) {
    return new Response('Not found', { status: 404 })
  }

  return new Response(new Uint8Array(image.image_data), {
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Type': image.image_mime_type,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
