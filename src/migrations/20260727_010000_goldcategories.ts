import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "goldcategories" (
      "id" serial PRIMARY KEY,
      "name" varchar NOT NULL UNIQUE,
      "icon" varchar
    );

    INSERT INTO "goldcategories" ("name", "icon")
    VALUES
      ('Gold Jewellery', 'lucide lucide-gem h-4 w-4'),
      ('Gold Coins', 'coins'),
      ('Gold Bars', 'bar')
    ON CONFLICT ("name") DO NOTHING;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS "goldcategories";
  `)
}
