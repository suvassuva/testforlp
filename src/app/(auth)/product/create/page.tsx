import type { Metadata } from 'next'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Pool } from 'pg'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { getCurrentGoldRates } from '@/lib/goldRates'

import { AdminShell } from '../../components/AdminShell'
import { CreateProductForm, type ProductGoldCategory } from './CreateProductForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Create Product | Attica Gold Company',
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export default async function CreateProductPage() {
  const cookieStore = await cookies()
  const session = parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)

  if (!session) {
    redirect('/auth/login')
  }

  const [categories, goldRates] = await Promise.all([getGoldCategories(), getCurrentGoldRates()])

  return (
    <AdminShell title="Create Product">
      <section className="rounded bg-white shadow-[0_5px_18px_rgba(33,37,41,0.06)]">
        <div className="border-b border-[#dde3ea] px-5 py-4">
          <h1 className="text-base font-bold text-[#40516a]">Store Product</h1>
        </div>
        <CreateProductForm categories={categories} goldRates={goldRates} />
      </section>
    </AdminShell>
  )
}

async function getGoldCategories(): Promise<ProductGoldCategory[]> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.goldcategories (
      id serial PRIMARY KEY,
      name varchar NOT NULL UNIQUE,
      icon varchar
    );
  `)

  const result = await pool.query<ProductGoldCategory>(
    `SELECT id, name
     FROM public.goldcategories
     ORDER BY name ASC`,
  )

  return result.rows
}
