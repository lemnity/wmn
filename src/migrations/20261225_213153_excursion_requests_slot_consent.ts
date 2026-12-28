import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "excursion_requests" ADD COLUMN "slot_at" timestamp(3) with time zone;
  ALTER TABLE "excursion_requests" ADD COLUMN "sharing_consent_at" timestamp(3) with time zone;
  CREATE INDEX "excursion_requests_slot_at_idx" ON "excursion_requests" USING btree ("slot_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "excursion_requests_slot_at_idx";
  ALTER TABLE "excursion_requests" DROP COLUMN "slot_at";
  ALTER TABLE "excursion_requests" DROP COLUMN "sharing_consent_at";`)
}
