import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_events_audience" AS ENUM('all', 'pregnancy', 'postpartum');
  ALTER TABLE "events" ADD COLUMN "slug" varchar;
  ALTER TABLE "events" ADD COLUMN "audience" "enum_events_audience" DEFAULT 'all' NOT NULL;
  ALTER TABLE "events" ADD COLUMN "is_online" boolean DEFAULT false;
  CREATE UNIQUE INDEX "events_slug_idx" ON "events" USING btree ("slug");
  CREATE UNIQUE INDEX "user_event_idx" ON "event_registrations" USING btree ("user_id","event_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "events_slug_idx";
  DROP INDEX "user_event_idx";
  ALTER TABLE "events" DROP COLUMN "slug";
  ALTER TABLE "events" DROP COLUMN "audience";
  ALTER TABLE "events" DROP COLUMN "is_online";
  DROP TYPE "public"."enum_events_audience";`)
}
