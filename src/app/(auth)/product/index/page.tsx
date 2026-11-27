import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getCurrentGoldRates } from '@/lib/goldRates'

import { AdminShell } from '../../components/AdminShell'
import { ProductsDatatable, type ProductCategoryOption, type ProductRow } from './ProductsDatatable'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Products | Attica Gold Company',
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export default async function ProductIndexPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  await ensureProductTables()
  const [products, categories, goldRates] = await Promise.all([
    getProducts(),
    getCategories(),
    getCurrentGoldRates(),
  ])

  return (
    <AdminShell title="Products">
      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Product List</h1>
        </div>
        <ProductsDatatable
          categories={categories}
          goldRates={goldRates}
          permissions={session.permissions}
          role={session.role}
          rows={products}
        />
      </section>
    </AdminShell>
  )
}

async function ensureProductTables() {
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
      ALTER COLUMN gram TYPE varchar USING gram::text;
  `)
}

async function getCategories(): Promise<ProductCategoryOption[]> {
  const result = await pool.query<ProductCategoryOption>(
    `SELECT id, name
     FROM public.goldcategories
     ORDER BY name ASC`,
  )

  return result.rows
}

async function getProducts(): Promise<ProductRow[]> {
  const result = await pool.query<ProductRow>(
    `SELECT
       product.id,
       product.name,
       COALESCE(product."product-slug", '') AS product_slug,
       product.goldcategory_id,
       COALESCE(goldcategories.name, '') AS goldcategory_name,
       product.purity,
       COALESCE(product.gram, '') AS gram,
       product.description,
       COALESCE(product.image, '') AS image,
       product.rate::text AS rate,
       product.status,
       product.created_at::text AS created_at,
       product.updated_at::text AS updated_at
     FROM public.product
     LEFT JOIN public.goldcategories
       ON goldcategories.id = product.goldcategory_id
     ORDER BY product.id DESC`,
  )

  return result.rows
}
