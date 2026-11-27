import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "goldcategories" (
      "id" serial PRIMARY KEY,
      "name" varchar NOT NULL UNIQUE,
      "icon" varchar
    );

    CREATE TABLE IF NOT EXISTS "product" (
      "id" serial PRIMARY KEY,
      "name" varchar NOT NULL,
      "product-slug" varchar,
      "goldcategory_id" integer NOT NULL REFERENCES "goldcategories"("id"),
      "purity" varchar NOT NULL,
      "gram" varchar,
      "description" text NOT NULL,
      "image" varchar NOT NULL,
      "rate" numeric(12, 2) NOT NULL,
      "status" integer NOT NULL DEFAULT 1 CHECK ("status" IN (0, 1)),
      "created_at" timestamp without time zone NOT NULL DEFAULT now(),
      "updated_at" timestamp without time zone NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "orders" (
      "id" bigserial PRIMARY KEY,
      "user_id" integer NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
      "order_number" varchar NOT NULL UNIQUE,
      "status" varchar NOT NULL DEFAULT 'pending',
      "customer_name" text NOT NULL,
      "mobile" text NOT NULL,
      "email" text NOT NULL,
      "address" text NOT NULL,
      "landmark" text,
      "payment_method" varchar NOT NULL DEFAULT 'branch-pickup',
      "branch_id" text NOT NULL,
      "branch_search" text,
      "kyc_file_name" text,
      "kyc_document_path" text,
      "subtotal" numeric(12, 2) NOT NULL DEFAULT 0,
      "gst" numeric(12, 2) NOT NULL DEFAULT 0,
      "total" numeric(12, 2) NOT NULL DEFAULT 0,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      "updated_at" timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "order_items" (
      "id" bigserial PRIMARY KEY,
      "order_id" bigint NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
      "product_id" integer NOT NULL REFERENCES "product"("id") ON DELETE RESTRICT,
      "quantity" integer NOT NULL CHECK ("quantity" > 0),
      "qty" integer,
      "product_name" text NOT NULL,
      "purity" text,
      "gram" text,
      "unit_price" numeric(12, 2) NOT NULL DEFAULT 0,
      "price" numeric(12, 2),
      "gst" numeric(12, 2),
      "cost" numeric(12, 2),
      "line_total" numeric(12, 2) NOT NULL DEFAULT 0,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      "updated_at" timestamptz NOT NULL DEFAULT now()
    );

    ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "kyc_document_path" text;
    ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "qty" integer;
    ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "price" numeric(12, 2);
    ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "gst" numeric(12, 2);
    ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "cost" numeric(12, 2);
    ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "updated_at" timestamptz NOT NULL DEFAULT now();

    CREATE INDEX IF NOT EXISTS "orders_user_id_idx" ON "orders" ("user_id");
    CREATE INDEX IF NOT EXISTS "order_items_order_id_idx" ON "order_items" ("order_id");
    CREATE INDEX IF NOT EXISTS "order_items_product_id_idx" ON "order_items" ("product_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "order_items";
    DROP TABLE IF EXISTS "orders";
  `)
}
