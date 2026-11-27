import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_sub" varchar;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_picture" varchar;
    ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "google_email_verified" boolean DEFAULT false;
    CREATE UNIQUE INDEX IF NOT EXISTS "users_google_sub_idx" ON "users" ("google_sub") WHERE "google_sub" IS NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "users_google_sub_idx";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "google_email_verified";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "google_picture";
    ALTER TABLE "users" DROP COLUMN IF EXISTS "google_sub";
  `)
}
