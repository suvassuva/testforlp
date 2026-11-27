import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "static_seo" (
      "id" serial PRIMARY KEY,
      "path" varchar NOT NULL UNIQUE,
      "label" varchar NOT NULL,
      "enabled" boolean NOT NULL DEFAULT true,
      "meta_title" varchar,
      "description" varchar,
      "keywords" varchar,
      "canonical_url" varchar,
      "article_published_time" varchar,
      "article_modified_time" varchar,
      "robots_content" varchar,
      "robots_index" boolean NOT NULL DEFAULT true,
      "robots_follow" boolean NOT NULL DEFAULT true,
      "no_archive" boolean NOT NULL DEFAULT false,
      "no_snippet" boolean NOT NULL DEFAULT false,
      "no_image_index" boolean NOT NULL DEFAULT false,
      "open_graph_title" varchar,
      "open_graph_description" varchar,
      "open_graph_image" varchar,
      "open_graph_locale" varchar,
      "open_graph_type" varchar,
      "open_graph_site_name" varchar,
      "open_graph_updated_time" varchar,
      "twitter_title" varchar,
      "twitter_description" varchar,
      "twitter_image" varchar,
      "twitter_label1" varchar,
      "twitter_data1" varchar,
      "custom_meta" jsonb NOT NULL DEFAULT '{}'::jsonb,
      "custom_meta_tags" jsonb NOT NULL DEFAULT '[]'::jsonb,
      "custom_link_tags" jsonb NOT NULL DEFAULT '[]'::jsonb,
      "schema_markup" text,
      "head_script" text,
      "body_script" text,
      "created_at" timestamptz NOT NULL DEFAULT NOW(),
      "updated_at" timestamptz NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS "static_seo_enabled_idx" ON "static_seo" ("enabled");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "static_seo";`)
}
