import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { hasAdminPermission } from '@/lib/adminPermissions'
import { getBuyGoldProductPath } from '@/lib/buyGoldProductPaths'
import { getCurrentGoldRates } from '@/lib/goldRates'
import { prepareProductImage } from '@/lib/productImages'
import {
  calculateAutoProductRate,
  isAutoPricedGoldCategory,
  isValidDecimalValue,
  normalizePurity,
} from '@/lib/productPricing'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

async function requireAdmin() {
  const cookieStore = await cookies()
  return parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)
}

function getProductId(id: string) {
  const productId = Number.parseInt(id, 10)
  return Number.isInteger(productId) && productId > 0 ? productId : null
}

function stringValue(value: FormDataEntryValue | null) {
  return String(value ?? '').trim()
}

function createProductSlug(name: string) {
  return name.toLowerCase().trim().replace(/\s+/g, '-')
}

async function ensureProductTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.goldcategories (
      id serial PRIMARY KEY,
      name varchar NOT NULL UNIQUE,
      icon varchar
    );

    CREATE TABLE IF NOT EXISTS public.product (
      id serial PRIMARY KEY,
      name varchar NOT NULL,
      "product-slug" varchar,
      goldcategory_id integer NOT NULL REFERENCES public.goldcategories(id),
      purity varchar NOT NULL,
      gram varchar,
      description text NOT NULL,
      image varchar NOT NULL,
      rate numeric(12, 2) NOT NULL,
      status integer NOT NULL DEFAULT 1 CHECK (status IN (0, 1)),
      created_at timestamp without time zone NOT NULL DEFAULT now(),
      updated_at timestamp without time zone NOT NULL DEFAULT now()
    );

    ALTER TABLE public.product
      ADD COLUMN IF NOT EXISTS "product-slug" varchar;

    ALTER TABLE public.product
      ADD COLUMN IF NOT EXISTS gram varchar;

    ALTER TABLE public.product
      ADD COLUMN IF NOT EXISTS status integer NOT NULL DEFAULT 1 CHECK (status IN (0, 1));

    ALTER TABLE public.product
      ADD COLUMN IF NOT EXISTS image_data bytea;

    ALTER TABLE public.product
      ADD COLUMN IF NOT EXISTS image_mime_type varchar;

    ALTER TABLE public.product
      ALTER COLUMN gram TYPE varchar USING gram::text;
  `)
}

async function getProductOrderUsage(productId: number) {
  const orderItemsTable = await pool.query<{ exists: boolean }>(
    `SELECT to_regclass('public.order_items') IS NOT NULL AS exists`,
  )

  if (!orderItemsTable.rows[0]?.exists) {
    return { itemCount: 0, orderCount: 0 }
  }

  const result = await pool.query<{ item_count: string; order_count: string }>(
    `SELECT
       COUNT(*)::text AS item_count,
       COUNT(DISTINCT order_id)::text AS order_count
     FROM public.order_items
     WHERE product_id = $1`,
    [productId],
  )

  return {
    itemCount: Number(result.rows[0]?.item_count || 0),
    orderCount: Number(result.rows[0]?.order_count || 0),
  }
}

function getDeleteDatabaseError(error: unknown) {
  const databaseError = error as { code?: string; constraint?: string; detail?: string; message?: string }

  if (databaseError.code === '23503') {
    return {
      message:
        'Cannot delete product because it is linked to existing orders or other records. Mark it Out of Stock instead, or remove the related records first.',
      status: 409,
    }
  }

  if (error instanceof Error && error.message) {
    return { message: `Could not delete product: ${error.message}`, status: 500 }
  }

  return { message: 'Could not delete product because of an unknown database error.', status: 500 }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (!hasAdminPermission({ permission: 'product_edit', permissions: session.permissions, role: session.role })) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const productId = getProductId(id)

  if (!productId) {
    return NextResponse.json({ message: 'Invalid product id' }, { status: 400 })
  }

  await ensureProductTable()

  try {
    const form = await request.formData()
    const name = stringValue(form.get('name'))
    const productSlug = createProductSlug(name)
    const goldCategoryId = Number(stringValue(form.get('goldcategory_id')))
    let purity = stringValue(form.get('purity'))
    const gram = stringValue(form.get('gram'))
    const description = stringValue(form.get('description'))
    const rateValue = stringValue(form.get('rate'))
    const status = Number(stringValue(form.get('status')) || '1')
    const imageFile = form.get('image')

    if (!name || !goldCategoryId || !purity || !gram || !description) {
      return NextResponse.json(
        { message: 'Name, category, purity, gram, and description are required' },
        { status: 400 },
      )
    }

    if (!isValidDecimalValue(gram)) {
      return NextResponse.json({ message: 'Gram must be a valid decimal number' }, { status: 400 })
    }

    if (![0, 1].includes(status)) {
      return NextResponse.json({ message: 'Invalid product status' }, { status: 400 })
    }

    const category = await pool.query<{ id: number; name: string }>(
      'SELECT id, name FROM public.goldcategories WHERE id = $1 LIMIT 1',
      [goldCategoryId],
    )

    if (!category.rowCount) {
      return NextResponse.json({ message: 'Selected gold category does not exist' }, { status: 400 })
    }

    const categoryName = category.rows[0].name
    const isAutoPriced = isAutoPricedGoldCategory(categoryName)
    let rate = Number(rateValue)

    if (isAutoPriced) {
      purity = normalizePurity(purity)
      const calculatedRate = calculateAutoProductRate({
        categoryName,
        gram,
        purity,
        rates: await getCurrentGoldRates(),
      })
      rate = Number(calculatedRate)

      if (!calculatedRate || !Number.isFinite(rate)) {
        return NextResponse.json(
          { message: 'Choose 22K or 24K purity and enter valid grams to calculate rate' },
          { status: 400 },
        )
      }
    } else if (!rateValue || !Number.isFinite(rate)) {
      return NextResponse.json({ message: 'Product rate is required' }, { status: 400 })
    }

    const current = await pool.query<{ image: string; product_slug: string }>(
      `SELECT image, COALESCE("product-slug", '') AS product_slug
       FROM public.product
       WHERE id = $1
       LIMIT 1`,
      [productId],
    )

    if (!current.rowCount) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 })
    }

    const productImage =
      imageFile instanceof File && imageFile.size > 0 ? await prepareProductImage(imageFile) : null
    const imagePath = productImage?.path ?? current.rows[0].image

    const result = await pool.query(
      `UPDATE public.product
       SET name = $1,
           "product-slug" = $2,
           goldcategory_id = $3,
           purity = $4,
           gram = $5,
           description = $6,
           image = $7,
           rate = $8,
           status = $9,
           image_data = COALESCE($11, image_data),
           image_mime_type = COALESCE($12, image_mime_type),
           updated_at = now()
       WHERE id = $10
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
      [
        name,
        productSlug,
        goldCategoryId,
        purity,
        gram,
        description,
        imagePath,
        rate,
        status,
        productId,
        productImage?.data ?? null,
        productImage?.contentType ?? null,
      ],
    )

    const previousSlug = current.rows[0].product_slug
    if (previousSlug && previousSlug !== productSlug) {
      revalidatePath(getBuyGoldProductPath(previousSlug))
    }
    revalidatePath(getBuyGoldProductPath(productSlug))
    revalidatePath('/buy-gold')
    revalidateTag('pages-sitemap', 'max')

    return NextResponse.json(result.rows[0])
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Could not update product' },
      { status: 500 },
    )
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  if (!hasAdminPermission({ permission: 'product_delete', permissions: session.permissions, role: session.role })) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const productId = getProductId(id)

  if (!productId) {
    return NextResponse.json({ message: 'Invalid product id' }, { status: 400 })
  }

  await ensureProductTable()

  try {
    const usage = await getProductOrderUsage(productId)

    if (usage.itemCount > 0) {
      const orderLabel = usage.orderCount === 1 ? 'order' : 'orders'
      const itemLabel = usage.itemCount === 1 ? 'order item' : 'order items'

      return NextResponse.json(
        {
          message: `Cannot delete this product because it is used in ${usage.orderCount} ${orderLabel} (${usage.itemCount} ${itemLabel}). Mark it Out of Stock instead, or delete the related orders first.`,
        },
        { status: 409 },
      )
    }

    const result = await pool.query<{ id: number; product_slug: string }>(
      `DELETE FROM public.product
       WHERE id = $1
       RETURNING id, COALESCE("product-slug", '') AS product_slug`,
      [productId],
    )

    if (!result.rows[0]) {
      return NextResponse.json({ message: 'Product not found' }, { status: 404 })
    }

    if (result.rows[0].product_slug) {
      revalidatePath(getBuyGoldProductPath(result.rows[0].product_slug))
    }
    revalidatePath('/buy-gold')
    revalidateTag('pages-sitemap', 'max')

    return NextResponse.json({ id: productId })
  } catch (error) {
    const deleteError = getDeleteDatabaseError(error)
    return NextResponse.json({ message: deleteError.message }, { status: deleteError.status })
  }
}
