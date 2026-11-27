import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_image_alt" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_image_width" integer;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_image_height" integer;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_image_type" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_image_alt";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_image_width";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_image_height";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_image_type";
  `)
}
