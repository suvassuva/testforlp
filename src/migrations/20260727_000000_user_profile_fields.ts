import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" varchar;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "image" varchar;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "address" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "users" DROP COLUMN IF EXISTS "phone";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "image";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "address";
  `)
}
