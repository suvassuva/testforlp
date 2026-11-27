import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "meta_canonical_url" varchar;
    ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "wordpress_author_name" varchar;
    ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "wordpress_id" numeric;
    ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "wordpress_source_url" varchar;
    ALTER TABLE "posts" ADD COLUMN IF NOT EXISTS "wordpress_modified_at" timestamp(3) with time zone;

    ALTER TABLE "_posts_v" ADD COLUMN IF NOT EXISTS "version_meta_canonical_url" varchar;
    ALTER TABLE "_posts_v" ADD COLUMN IF NOT EXISTS "version_wordpress_author_name" varchar;
    ALTER TABLE "_posts_v" ADD COLUMN IF NOT EXISTS "version_wordpress_id" numeric;
    ALTER TABLE "_posts_v" ADD COLUMN IF NOT EXISTS "version_wordpress_source_url" varchar;
    ALTER TABLE "_posts_v" ADD COLUMN IF NOT EXISTS "version_wordpress_modified_at" timestamp(3) with time zone;

    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "wordpress_id" numeric;
    ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "wordpress_source_url" varchar;
    ALTER TABLE "categories" ADD COLUMN IF NOT EXISTS "wordpress_id" numeric;

    CREATE UNIQUE INDEX IF NOT EXISTS "posts_wordpress_id_idx" ON "posts" USING btree ("wordpress_id");
    CREATE INDEX IF NOT EXISTS "_posts_v_version_wordpress_id_idx" ON "_posts_v" USING btree ("version_wordpress_id");
    CREATE UNIQUE INDEX IF NOT EXISTS "media_wordpress_id_idx" ON "media" USING btree ("wordpress_id");
    CREATE INDEX IF NOT EXISTS "media_wordpress_source_url_idx" ON "media" USING btree ("wordpress_source_url");
    CREATE UNIQUE INDEX IF NOT EXISTS "categories_wordpress_id_idx" ON "categories" USING btree ("wordpress_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP INDEX IF EXISTS "posts_wordpress_id_idx";
    DROP INDEX IF EXISTS "_posts_v_version_wordpress_id_idx";
    DROP INDEX IF EXISTS "media_wordpress_id_idx";
    DROP INDEX IF EXISTS "media_wordpress_source_url_idx";
    DROP INDEX IF EXISTS "categories_wordpress_id_idx";

    ALTER TABLE "posts" DROP COLUMN IF EXISTS "meta_canonical_url";
    ALTER TABLE "posts" DROP COLUMN IF EXISTS "wordpress_author_name";
    ALTER TABLE "posts" DROP COLUMN IF EXISTS "wordpress_id";
    ALTER TABLE "posts" DROP COLUMN IF EXISTS "wordpress_source_url";
    ALTER TABLE "posts" DROP COLUMN IF EXISTS "wordpress_modified_at";

    ALTER TABLE "_posts_v" DROP COLUMN IF EXISTS "version_meta_canonical_url";
    ALTER TABLE "_posts_v" DROP COLUMN IF EXISTS "version_wordpress_author_name";
    ALTER TABLE "_posts_v" DROP COLUMN IF EXISTS "version_wordpress_id";
    ALTER TABLE "_posts_v" DROP COLUMN IF EXISTS "version_wordpress_source_url";
    ALTER TABLE "_posts_v" DROP COLUMN IF EXISTS "version_wordpress_modified_at";

    ALTER TABLE "media" DROP COLUMN IF EXISTS "wordpress_id";
    ALTER TABLE "media" DROP COLUMN IF EXISTS "wordpress_source_url";
    ALTER TABLE "categories" DROP COLUMN IF EXISTS "wordpress_id";
  `)
}
