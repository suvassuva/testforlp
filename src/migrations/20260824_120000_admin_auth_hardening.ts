import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE IF EXISTS public.admins DROP COLUMN IF EXISTS password_hint;

    CREATE TABLE IF NOT EXISTS public.admin_login_attempts (
      attempt_key VARCHAR(64) PRIMARY KEY,
      failure_count INTEGER NOT NULL DEFAULT 0,
      window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      locked_until TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS admin_login_attempts_updated_at_idx
      ON public.admin_login_attempts (updated_at);
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE IF EXISTS public.admin_login_attempts;
  `)
}
