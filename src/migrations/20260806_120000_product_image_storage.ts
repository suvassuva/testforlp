import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "image_data" bytea;
    ALTER TABLE "product" ADD COLUMN IF NOT EXISTS "image_mime_type" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "product" DROP COLUMN IF EXISTS "image_mime_type";
    ALTER TABLE "product" DROP COLUMN IF EXISTS "image_data";
  `)
}
