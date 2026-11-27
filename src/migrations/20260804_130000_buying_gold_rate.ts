import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "buying_gold_rate" (
      "id" integer PRIMARY KEY DEFAULT 1,
      "rate_24k" numeric(12, 2) NOT NULL,
      "rate_22k" numeric(12, 2) NOT NULL,
      "updated_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "buying_gold_rate_singleton" CHECK ("id" = 1)
    );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "buying_gold_rate";`)
}
