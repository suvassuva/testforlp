import { Pool } from 'pg'

export type GoldRates = {
  id: number
  rate22k: string
  rate24k: string
  updatedAt: string | null
}

const DEFAULT_GOLD_RATES: GoldRates = {
  id: 1,
  rate22k: '13017',
  rate24k: '14150',
  updatedAt: null,
}

declare global {
  var atticaGoldRatesPool: Pool | undefined
}

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }

  globalThis.atticaGoldRatesPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
  })

  return globalThis.atticaGoldRatesPool
}

async function ensureGoldRatesTable() {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS public.gold_rates (
      id integer PRIMARY KEY DEFAULT 1,
      rate_24k numeric(12, 2) NOT NULL,
      rate_22k numeric(12, 2) NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT gold_rates_singleton CHECK (id = 1)
    )
  `)
}

export async function getCurrentGoldRates(): Promise<GoldRates> {
  await ensureGoldRatesTable()

  const result = await getPool().query<{
    id: number
    rate22k: string
    rate24k: string
    updatedAt: string
  }>(
    `SELECT
       id,
       regexp_replace(rate_22k::text, '\\.?0+$', '') AS "rate22k",
       regexp_replace(rate_24k::text, '\\.?0+$', '') AS "rate24k",
       updated_at::text AS "updatedAt"
     FROM public.gold_rates
     WHERE id = 1
     LIMIT 1`,
  )

  return result.rows[0] ?? DEFAULT_GOLD_RATES
}

export async function upsertGoldRates({ rate22k, rate24k }: { rate22k: number; rate24k: number }) {
  await ensureGoldRatesTable()

  const result = await getPool().query<{
    id: number
    rate22k: string
    rate24k: string
    updatedAt: string
  }>(
    `INSERT INTO public.gold_rates (id, rate_24k, rate_22k, updated_at)
     VALUES (1, $1, $2, now())
     ON CONFLICT (id) DO UPDATE
     SET rate_24k = EXCLUDED.rate_24k,
         rate_22k = EXCLUDED.rate_22k,
         updated_at = now()
     RETURNING
       id,
       regexp_replace(rate_22k::text, '\\.?0+$', '') AS "rate22k",
       regexp_replace(rate_24k::text, '\\.?0+$', '') AS "rate24k",
       updated_at::text AS "updatedAt"`,
    [rate24k, rate22k],
  )

  await syncAutoPricedProductRates({ rate22k, rate24k })

  return result.rows[0]
}

async function syncAutoPricedProductRates({
  rate22k,
  rate24k,
}: {
  rate22k: number
  rate24k: number
}) {
  const tableResult = await getPool().query<{
    hasCategories: string | null
    hasProduct: string | null
  }>(
    `SELECT
       to_regclass('public.product')::text AS "hasProduct",
       to_regclass('public.goldcategories')::text AS "hasCategories"`,
  )
  const tables = tableResult.rows[0]

  if (!tables?.hasProduct || !tables.hasCategories) {
    return
  }

  await getPool().query(
    `UPDATE public.product
     SET rate = CASE
       WHEN regexp_replace(lower(product.purity), '\\s+', '', 'g') = '22k'
         THEN $1::numeric * product.gram::numeric
       WHEN regexp_replace(lower(product.purity), '\\s+', '', 'g') = '24k'
         THEN $2::numeric * product.gram::numeric
       ELSE product.rate
     END,
     updated_at = now()
     FROM public.goldcategories
     WHERE goldcategories.id = product.goldcategory_id
       AND lower(regexp_replace(replace(trim(goldcategories.name), '&', 'and'), '\\s+', ' ', 'g')) IN (
         'gold bar',
         'gold bars',
         'gold coin',
         'gold coins',
         'gold jewellery',
         'gold jewelry'
       )
       AND product.gram ~ '^\\d+(\\.\\d)?\\d*$'
       AND regexp_replace(lower(product.purity), '\\s+', '', 'g') IN ('22k', '24k')`,
    [rate22k, rate24k],
  )
}
