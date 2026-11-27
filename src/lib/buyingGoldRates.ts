import { Pool } from 'pg'

import type { GoldRates } from './goldRates'

const DEFAULT_BUYING_GOLD_RATES: GoldRates = {
  id: 1,
  rate22k: '13017',
  rate24k: '14150',
  updatedAt: null,
}

declare global {
  var atticaBuyingGoldRatesPool: Pool | undefined
}

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }

  globalThis.atticaBuyingGoldRatesPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
  })

  return globalThis.atticaBuyingGoldRatesPool
}

async function ensureBuyingGoldRateTable() {
  await getPool().query(`
    CREATE TABLE IF NOT EXISTS public.buying_gold_rate (
      id integer PRIMARY KEY DEFAULT 1,
      rate_24k numeric(12, 2) NOT NULL,
      rate_22k numeric(12, 2) NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT buying_gold_rate_singleton CHECK (id = 1)
    )
  `)
}

export async function getCurrentBuyingGoldRates(): Promise<GoldRates> {
  await ensureBuyingGoldRateTable()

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
     FROM public.buying_gold_rate
     WHERE id = 1
     LIMIT 1`,
  )

  return result.rows[0] ?? DEFAULT_BUYING_GOLD_RATES
}

export async function upsertBuyingGoldRates({
  rate22k,
  rate24k,
}: {
  rate22k: number
  rate24k: number
}) {
  await ensureBuyingGoldRateTable()

  const result = await getPool().query<{
    id: number
    rate22k: string
    rate24k: string
    updatedAt: string
  }>(
    `INSERT INTO public.buying_gold_rate (id, rate_24k, rate_22k, updated_at)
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

  return result.rows[0]
}
