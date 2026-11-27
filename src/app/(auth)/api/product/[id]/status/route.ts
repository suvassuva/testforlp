import { revalidatePath, revalidateTag } from 'next/cache'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { hasAdminPermission } from '@/lib/adminPermissions'
import { getBuyGoldProductPath } from '@/lib/buyGoldProductPaths'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (!hasAdminPermission({ permission: 'product_status', permissions: session.permissions, role: session.role })) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const productId = Number.parseInt(id, 10)
  const body = (await request.json()) as { status?: unknown }
  const status = Number(body.status)

  if (!Number.isInteger(productId) || productId <= 0 || ![0, 1].includes(status)) {
    return NextResponse.json({ message: 'Invalid product status' }, { status: 400 })
  }

  const result = await pool.query(
    `UPDATE public.product
     SET status = $1,
         updated_at = now()
     WHERE id = $2
     RETURNING
       id,
       name,
       COALESCE("product-slug", '') AS product_slug,
       goldcategory_id,
       (SELECT COALESCE(goldcategories.name, '') FROM public.goldcategories WHERE goldcategories.id = product.goldcategory_id) AS goldcategory_name,
       purity,
       gram::text,
       description,
       image,
       rate::text,
       status,
       created_at::text AS created_at,
       updated_at::text AS updated_at`,
    [status, productId],
  )
  const product = result.rows[0]

  if (!product) {
    return NextResponse.json({ message: 'Product not found' }, { status: 404 })
  }

  if (product.product_slug) {
    revalidatePath(getBuyGoldProductPath(product.product_slug))
  }
  revalidatePath('/buy-gold')
  revalidateTag('pages-sitemap', 'max')

  return NextResponse.json(product)
}
