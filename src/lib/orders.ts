import { toProtectedKycUrl } from '@/lib/kycStorage'
import { Pool } from 'pg'

import type { CartItem } from './cart'

declare global {
  var atticaOrdersPool: Pool | undefined
}

type CheckoutOrderInput = {
  address: string
  branchId: string
  branchSearch: string
  email: string
  items: CartItem[]
  kycDocumentPath: string
  landmark: string
  mobile: string
  name: string
  paymentMethod: string
  userId: number
}

export type UserOrder = {
  branchId: string
  createdAt: string
  id: number
  items: UserOrderItem[]
  kycDocumentPath: string
  orderNumber: string
  status: string
  total: string
}

export type UserOrderInvoice = UserOrder & {
  address: string
  customerName: string
  email: string
  gst: string
  mobile: string
  paymentMethod: string
  subtotal: string
  updatedAt: string
}

export type UserOrderItem = {
  cost: string
  gram: string
  image: string
  productId: number
  productName: string
  purity: string
  qty: number
}

export type AdminOrderItem = UserOrderItem & {
  gst: string
  unitPrice: string
}

export type AdminOrder = {
  address: string
  branchId: string
  branchSearch: string
  createdAt: string
  customerName: string
  email: string
  gst: string
  id: number
  items: AdminOrderItem[]
  kycDocumentPath: string
  landmark: string
  mobile: string
  orderNumber: string
  paymentMethod: string
  status: string
  subtotal: string
  total: string
  updatedAt: string
  userId: number
}

export type AdminOrderStatus = 'pending' | 'delivered' | 'rejected'

const adminOrderStatuses = new Set<AdminOrderStatus>(['pending', 'delivered', 'rejected'])

export function isAdminOrderStatus(value: string): value is AdminOrderStatus {
  return adminOrderStatuses.has(value as AdminOrderStatus)
}

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured')
  }

  globalThis.atticaOrdersPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
  })

  return globalThis.atticaOrdersPool
}

export async function ensureOrderTables() {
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

    CREATE TABLE IF NOT EXISTS public.orders (
      id BIGSERIAL PRIMARY KEY,
      user_id integer NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
      order_number varchar NOT NULL UNIQUE,
      status varchar NOT NULL DEFAULT 'pending',
      customer_name text NOT NULL,
      mobile text NOT NULL,
      email text NOT NULL,
      address text NOT NULL,
      landmark text,
      payment_method varchar NOT NULL DEFAULT 'branch-pickup',
      branch_id text NOT NULL,
      branch_search text,
      kyc_file_name text,
      kyc_document_path text,
      subtotal numeric(12, 2) NOT NULL DEFAULT 0,
      gst numeric(12, 2) NOT NULL DEFAULT 0,
      total numeric(12, 2) NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS public.order_items (
      id BIGSERIAL PRIMARY KEY,
      order_id bigint NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
      product_id integer NOT NULL REFERENCES public.product(id) ON DELETE RESTRICT,
      quantity integer NOT NULL CHECK (quantity > 0),
      qty integer,
      product_name text NOT NULL,
      purity text,
      gram text,
      unit_price numeric(12, 2) NOT NULL DEFAULT 0,
      price numeric(12, 2),
      gst numeric(12, 2),
      cost numeric(12, 2),
      line_total numeric(12, 2) NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS kyc_document_path text;
    ALTER TABLE public.product ADD COLUMN IF NOT EXISTS status integer NOT NULL DEFAULT 1 CHECK (status IN (0, 1));
    ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS qty integer;
    ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS price numeric(12, 2);
    ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS gst numeric(12, 2);
    ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS cost numeric(12, 2);
    ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

    CREATE INDEX IF NOT EXISTS orders_user_id_idx ON public.orders (user_id);
    CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON public.order_items (order_id);
    CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON public.order_items (product_id);
  `)
}

export async function createCheckoutOrder(input: CheckoutOrderInput) {
  await ensureOrderTables()

  const items = normalizeOrderItems(input.items)

  if (!items.length) {
    throw new Error('Cart is empty')
  }

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
  const gst = Math.round(subtotal * 0.03)
  const total = subtotal + gst
  const client = await getPool().connect()

  try {
    await client.query('BEGIN')

    const orderNumber = `ATT-${Date.now()}-${input.userId}`
    const orderResult = await client.query<{ id: string; order_number: string }>(
      `INSERT INTO public.orders (
         user_id,
         order_number,
         customer_name,
         mobile,
         email,
         address,
         landmark,
         payment_method,
         branch_id,
         branch_search,
         kyc_file_name,
         kyc_document_path,
         subtotal,
         gst,
         total
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING id::text, order_number`,
      [
        input.userId,
        orderNumber,
        input.name,
        input.mobile,
        input.email,
        input.address,
        input.landmark,
        input.paymentMethod,
        input.branchId,
        input.branchSearch,
        input.kycDocumentPath,
        input.kycDocumentPath,
        subtotal,
        gst,
        total,
      ],
    )

    const order = orderResult.rows[0]

    for (const item of items) {
      const productExists = await client.query<{ status: number }>(
        'SELECT status FROM public.product WHERE id = $1 LIMIT 1',
        [item.productId],
      )

      if (!productExists.rowCount) {
        throw new Error(`Invalid product id: ${item.productId}`)
      }

      if (productExists.rows[0]?.status !== 1) {
        throw new Error(`${item.name} is out of stock`)
      }

      await client.query(
        `INSERT INTO public.order_items (
           order_id,
           product_id,
           quantity,
           qty,
           product_name,
           purity,
           gram,
           unit_price,
           price,
           gst,
           cost,
           line_total
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          order.id,
          item.productId,
          item.quantity,
          item.quantity,
          item.name,
          item.purity,
          item.gram,
          item.unitPrice,
          item.unitPrice,
          item.gst,
          item.cost,
          item.cost,
        ],
      )
    }

    await client.query('COMMIT')

    return {
      id: Number(order.id),
      orderNumber: order.order_number,
      total,
    }
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

export async function getUserOrders(userId: number): Promise<UserOrder[]> {
  await ensureOrderTables()

  const ordersResult = await getPool().query<{
    branch_id: string
    created_at: Date
    id: string
    kyc_document_path: string | null
    order_number: string
    status: string
    total: string
  }>(
    `SELECT
       id::text,
       order_number,
       status,
       branch_id,
       COALESCE(kyc_document_path, '') AS kyc_document_path,
       total::text,
       created_at
     FROM public.orders
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [userId],
  )

  if (!ordersResult.rows.length) return []

  const orderIds = ordersResult.rows.map((order) => Number(order.id))
  const itemsResult = await getPool().query<{
    cost: string | null
    gram: string | null
    image: string | null
    order_id: string
    product_id: number
    product_name: string
    purity: string | null
    qty: number | null
    quantity: number
  }>(
    `SELECT
       order_items.order_id::text,
       order_items.product_id,
       order_items.product_name,
       COALESCE(order_items.purity, '') AS purity,
       COALESCE(order_items.gram, '') AS gram,
       COALESCE(product.image, '') AS image,
       order_items.quantity,
       order_items.qty,
       COALESCE(order_items.cost, order_items.line_total)::text AS cost
     FROM public.order_items
     INNER JOIN public.product ON product.id = order_items.product_id
     WHERE order_items.order_id = ANY($1::bigint[])
     ORDER BY order_items.id ASC`,
    [orderIds],
  )
  const itemsByOrder = new Map<string, UserOrderItem[]>()

  for (const item of itemsResult.rows) {
    const items = itemsByOrder.get(item.order_id) ?? []
    items.push({
      cost: item.cost ?? '0',
      gram: item.gram ?? '',
      image: item.image ?? '',
      productId: item.product_id,
      productName: item.product_name,
      purity: item.purity ?? '',
      qty: item.qty ?? item.quantity,
    })
    itemsByOrder.set(item.order_id, items)
  }

  return ordersResult.rows.map((order) => ({
    branchId: order.branch_id,
    createdAt: order.created_at.toISOString(),
    id: Number(order.id),
    items: itemsByOrder.get(order.id) ?? [],
    kycDocumentPath: toProtectedKycUrl(order.kyc_document_path ?? ''),
    orderNumber: order.order_number,
    status: order.status,
    total: order.total,
  }))
}

export async function getAdminOrdersByStatus(status: AdminOrderStatus): Promise<AdminOrder[]> {
  await ensureOrderTables()

  const ordersResult = await getPool().query<{
    address: string
    branch_id: string
    branch_search: string | null
    created_at: Date
    customer_name: string
    email: string
    gst: string
    id: string
    kyc_document_path: string | null
    landmark: string | null
    mobile: string
    order_number: string
    payment_method: string
    status: string
    subtotal: string
    total: string
    updated_at: Date
    user_id: number
  }>(
    `SELECT
       id::text,
       user_id,
       order_number,
       status,
       customer_name,
       mobile,
       email,
       address,
       COALESCE(landmark, '') AS landmark,
       payment_method,
       branch_id,
       COALESCE(branch_search, '') AS branch_search,
       COALESCE(kyc_document_path, '') AS kyc_document_path,
       subtotal::text,
       gst::text,
       total::text,
       created_at,
       updated_at
     FROM public.orders
     WHERE lower(status) = $1
     ORDER BY created_at DESC, id DESC`,
    [status],
  )

  if (!ordersResult.rows.length) return []

  const orderIds = ordersResult.rows.map((order) => Number(order.id))
  const itemsResult = await getPool().query<{
    cost: string | null
    gram: string | null
    gst: string | null
    image: string | null
    order_id: string
    product_id: number
    product_name: string
    purity: string | null
    qty: number | null
    quantity: number
    unit_price: string
  }>(
    `SELECT
       order_items.order_id::text,
       order_items.product_id,
       order_items.product_name,
       COALESCE(order_items.purity, '') AS purity,
       COALESCE(order_items.gram, '') AS gram,
       COALESCE(product.image, '') AS image,
       order_items.quantity,
       order_items.qty,
       order_items.unit_price::text AS unit_price,
       COALESCE(order_items.gst, 0)::text AS gst,
       COALESCE(order_items.cost, order_items.line_total)::text AS cost
     FROM public.order_items
     LEFT JOIN public.product ON product.id = order_items.product_id
     WHERE order_items.order_id = ANY($1::bigint[])
     ORDER BY order_items.order_id ASC, order_items.id ASC`,
    [orderIds],
  )
  const itemsByOrder = new Map<string, AdminOrderItem[]>()

  for (const item of itemsResult.rows) {
    const items = itemsByOrder.get(item.order_id) ?? []
    items.push({
      cost: item.cost ?? '0',
      gram: item.gram ?? '',
      gst: item.gst ?? '0',
      image: item.image ?? '',
      productId: item.product_id,
      productName: item.product_name,
      purity: item.purity ?? '',
      qty: item.qty ?? item.quantity,
      unitPrice: item.unit_price,
    })
    itemsByOrder.set(item.order_id, items)
  }

  return ordersResult.rows.map((order) => ({
    address: order.address,
    branchId: order.branch_id,
    branchSearch: order.branch_search ?? '',
    createdAt: order.created_at.toISOString(),
    customerName: order.customer_name,
    email: order.email,
    gst: order.gst,
    id: Number(order.id),
    items: itemsByOrder.get(order.id) ?? [],
    kycDocumentPath: toProtectedKycUrl(order.kyc_document_path ?? ''),
    landmark: order.landmark ?? '',
    mobile: order.mobile,
    orderNumber: order.order_number,
    paymentMethod: order.payment_method,
    status: order.status,
    subtotal: order.subtotal,
    total: order.total,
    updatedAt: order.updated_at.toISOString(),
    userId: order.user_id,
  }))
}

export function getPendingAdminOrders() {
  return getAdminOrdersByStatus('pending')
}

export async function updateAdminOrderStatus({
  orderId,
  status,
}: {
  orderId: number
  status: AdminOrderStatus
}) {
  await ensureOrderTables()

  const result = await getPool().query<{ id: string; status: string }>(
    `UPDATE public.orders
     SET status = $1,
         updated_at = now()
     WHERE id = $2
     RETURNING id::text, status`,
    [status, orderId],
  )
  const order = result.rows[0]

  return order ? { id: Number(order.id), status: order.status } : null
}

export async function getUserOrderInvoice({
  orderId,
  userId,
}: {
  orderId: number
  userId: number
}): Promise<UserOrderInvoice | null> {
  await ensureOrderTables()

  const orderResult = await getPool().query<{
    address: string
    branch_id: string
    created_at: Date
    customer_name: string
    email: string
    gst: string
    id: string
    kyc_document_path: string | null
    mobile: string
    order_number: string
    payment_method: string
    status: string
    subtotal: string
    total: string
    updated_at: Date
  }>(
    `SELECT
       id::text,
       order_number,
       status,
       customer_name,
       mobile,
       email,
       address,
       payment_method,
       branch_id,
       COALESCE(kyc_document_path, '') AS kyc_document_path,
       subtotal::text,
       gst::text,
       total::text,
       created_at,
       updated_at
     FROM public.orders
     WHERE id = $1 AND user_id = $2
     LIMIT 1`,
    [orderId, userId],
  )
  const order = orderResult.rows[0]

  if (!order) return null

  const itemsResult = await getPool().query<{
    cost: string | null
    gram: string | null
    image: string | null
    product_id: number
    product_name: string
    purity: string | null
    qty: number | null
    quantity: number
  }>(
    `SELECT
       order_items.product_id,
       order_items.product_name,
       COALESCE(order_items.purity, '') AS purity,
       COALESCE(order_items.gram, '') AS gram,
       COALESCE(product.image, '') AS image,
       order_items.quantity,
       order_items.qty,
       COALESCE(order_items.cost, order_items.line_total)::text AS cost
     FROM public.order_items
     INNER JOIN public.product ON product.id = order_items.product_id
     WHERE order_items.order_id = $1
     ORDER BY order_items.id ASC`,
    [orderId],
  )

  return {
    address: order.address,
    branchId: order.branch_id,
    createdAt: order.created_at.toISOString(),
    customerName: order.customer_name,
    email: order.email,
    gst: order.gst,
    id: Number(order.id),
    items: itemsResult.rows.map((item) => ({
      cost: item.cost ?? '0',
      gram: item.gram ?? '',
      image: item.image ?? '',
      productId: item.product_id,
      productName: item.product_name,
      purity: item.purity ?? '',
      qty: item.qty ?? item.quantity,
    })),
    kycDocumentPath: toProtectedKycUrl(order.kyc_document_path ?? ''),
    mobile: order.mobile,
    orderNumber: order.order_number,
    paymentMethod: order.payment_method,
    status: order.status,
    subtotal: order.subtotal,
    total: order.total,
    updatedAt: order.updated_at.toISOString(),
  }
}

function normalizeOrderItems(items: CartItem[]) {
  return items
    .map((item) => ({
      gram: item.gram || '',
      name: item.name,
      productId: Number(item.id),
      purity: item.purity || '',
      quantity: Math.max(1, Math.floor(Number(item.quantity)) || 1),
      unitPrice: getItemPrice(item),
    }))
    .map((item) => ({
      ...item,
      cost: item.unitPrice * item.quantity,
      gst: Math.round(item.unitPrice * item.quantity * 0.03),
    }))
    .filter((item) => Number.isInteger(item.productId) && item.productId > 0)
}

function getItemPrice(item: CartItem) {
  const price = Number(String(item.rate).replace(/[^\d.]/g, ''))
  return Number.isFinite(price) ? price : 0
}
