import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "robots_content" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "article_published_time" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "article_modified_time" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_locale" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_type" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_site_name" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "open_graph_updated_time" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "twitter_label1" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "twitter_data1" varchar;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "custom_meta_tags" jsonb NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE "static_seo" ADD COLUMN IF NOT EXISTS "custom_link_tags" jsonb NOT NULL DEFAULT '[]'::jsonb;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "custom_link_tags";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "custom_meta_tags";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "twitter_data1";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "twitter_label1";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_updated_time";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_site_name";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_type";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "open_graph_locale";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "article_modified_time";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "article_published_time";
    ALTER TABLE "static_seo" DROP COLUMN IF EXISTS "robots_content";
  `)
}
