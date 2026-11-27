import { Pool } from 'pg'

export type BuyGoldCategory = {
  id: number
  icon: string
  label: string
  slug: string
}

export type BuyGoldProduct = {
  categoryId: number
  categoryLabel: string
  categorySlug: string
  description: string
  gram: string
  id: number
  image: string
  name: string
  purity: string
  rate: string
  slug: string
  status: number
  updatedAt: string
}

declare global {
  var atticaBuyGoldPool: Pool | undefined
}

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }

  globalThis.atticaBuyGoldPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
  })

  return globalThis.atticaBuyGoldPool
}

export function createSlug(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, '-')
}

async function ensureProductTables() {
  await getPool().query(`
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
      ALTER COLUMN gram TYPE varchar USING gram::text;
  `)
}

export async function getBuyGoldCategories(): Promise<BuyGoldCategory[]> {
  await ensureProductTables()

  const result = await getPool().query<{ icon: string | null; id: number; name: string }>(
    `SELECT id, name, COALESCE(icon, '') AS icon
     FROM public.goldcategories
     ORDER BY name ASC`,
  )

  return result.rows.map((category) => ({
    id: category.id,
    icon: category.icon ?? '',
    label: category.name,
    slug: createSlug(category.name),
  }))
}

export async function getBuyGoldProducts(): Promise<BuyGoldProduct[]> {
  await ensureProductTables()

  const result = await getPool().query<{
    category_id: number
    category_label: string
    description: string
    gram: string | null
    id: number
    image: string
    name: string
    product_slug: string
    purity: string
    rate: string
    status: number
    updated_at: string
  }>(
    `SELECT
       product.id,
       product.name,
       COALESCE(product."product-slug", '') AS product_slug,
       product.goldcategory_id AS category_id,
       goldcategories.name AS category_label,
       product.purity,
       COALESCE(product.gram, '') AS gram,
       product.description,
       COALESCE(product.image, '') AS image,
       product.rate::text AS rate,
       product.status,
       product.updated_at::text AS updated_at
     FROM public.product
     INNER JOIN public.goldcategories
       ON goldcategories.id = product.goldcategory_id
     ORDER BY product.status DESC, product.id DESC`,
  )

  return result.rows.map((product) => ({
    categoryId: product.category_id,
    categoryLabel: product.category_label,
    categorySlug: createSlug(product.category_label),
    description: product.description,
    gram: product.gram ?? '',
    id: product.id,
    image: product.image,
    name: product.name,
    purity: product.purity,
    rate: product.rate,
    slug: product.product_slug || createSlug(product.name),
    status: product.status,
    updatedAt: product.updated_at,
  }))
}

export async function getBuyGoldProduct(slug: string) {
  const products = await getBuyGoldProducts()
  return products.find((product) => product.slug === slug)
}
