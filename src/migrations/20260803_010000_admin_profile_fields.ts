import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "phone" bigint;
    ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "address" text;
    ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "image" varchar(255);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "admins" DROP COLUMN IF EXISTS "image";
    ALTER TABLE "admins" DROP COLUMN IF EXISTS "address";
    ALTER TABLE "admins" DROP COLUMN IF EXISTS "phone";
  `)
}
