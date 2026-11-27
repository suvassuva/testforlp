import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "blog_wordpress_status" (
      "source_key" varchar PRIMARY KEY,
      "spreadsheet_id" varchar NOT NULL,
      "sheet_gid" bigint NOT NULL,
      "blog_number" integer NOT NULL,
      "sheet_title" varchar,
      "sheet_slug" varchar,
      "normalized_slug" varchar,
      "wordpress_post_id" bigint,
      "wordpress_type" varchar,
      "wordpress_slug" varchar,
      "wordpress_link" text,
      "wordpress_status" varchar,
      "match_status" varchar NOT NULL DEFAULT 'unchecked',
      "match_method" varchar,
      "confidence" numeric(5, 4),
      "last_checked_at" timestamp(3) with time zone,
      "last_error" text,
      "created_at" timestamp(3) with time zone NOT NULL DEFAULT now(),
      "updated_at" timestamp(3) with time zone NOT NULL DEFAULT now()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS "blog_wordpress_status_source_idx"
      ON "blog_wordpress_status" ("spreadsheet_id", "sheet_gid", "blog_number");
    CREATE INDEX IF NOT EXISTS "blog_wordpress_status_match_idx"
      ON "blog_wordpress_status" ("match_status");
    CREATE INDEX IF NOT EXISTS "blog_wordpress_status_slug_idx"
      ON "blog_wordpress_status" ("normalized_slug");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP TABLE IF EXISTS "blog_wordpress_status";`)
}

