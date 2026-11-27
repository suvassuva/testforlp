import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "meta_focus_keywords" varchar;
    ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "meta_schema_markup_notes" varchar;

    ALTER TABLE "_posts_v" ADD COLUMN IF NOT EXISTS "version_meta_focus_keywords" varchar;
    ALTER TABLE "_posts_v" ADD COLUMN IF NOT EXISTS "version_meta_schema_markup_notes" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "posts" DROP COLUMN IF EXISTS "meta_focus_keywords";
    ALTER TABLE "posts" DROP COLUMN IF EXISTS "meta_schema_markup_notes";

    ALTER TABLE "_posts_v" DROP COLUMN IF EXISTS "version_meta_focus_keywords";
    ALTER TABLE "_posts_v" DROP COLUMN IF EXISTS "version_meta_schema_markup_notes";
  `)
}
