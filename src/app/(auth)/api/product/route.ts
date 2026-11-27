import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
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
      goldcategory_id integer NOT NULL REFERENCES public.goldcategories(id),
      purity varchar NOT NULL,
      gram varchar NOT NULL,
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

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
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
    const statusValue = stringValue(form.get('status')) || '1'
    const status = Number(statusValue)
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

    if (!(imageFile instanceof File) || imageFile.size === 0) {
      return NextResponse.json({ message: 'Product image is required' }, { status: 400 })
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

    const productImage = await prepareProductImage(imageFile)
    const result = await pool.query(
      `INSERT INTO public.product (
         name,
         "product-slug",
         goldcategory_id,
         purity,
         gram,
         description,
         image,
         image_data,
         image_mime_type,
         rate,
         status,
         created_at,
         updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, now(), now())
       RETURNING
         id,
         name,
         COALESCE("product-slug", '') AS product_slug,
         goldcategory_id,
         purity,
         gram::text,
         description,
         COALESCE(image, '') AS image,
         rate::text,
         status,
         created_at,
         updated_at`,
      [
        name,
        productSlug,
        goldCategoryId,
        purity,
        gram,
        description,
        productImage.path,
        productImage.data,
        productImage.contentType,
        rate,
        status,
      ],
    )

    revalidatePath(getBuyGoldProductPath(productSlug))
    revalidatePath('/buy-gold')
    revalidateTag('pages-sitemap', 'max')

    return NextResponse.json(result.rows[0], { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Could not store product' },
      { status: 500 },
    )
  }
}
