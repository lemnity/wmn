import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Только notification-channels: endpoint push-подписки и день последнего напоминания (этап 3).
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "notification_channels" ADD COLUMN "endpoint" varchar;
  ALTER TABLE "notification_channels" ADD COLUMN "last_reminder_on" varchar;
  CREATE INDEX "notification_channels_endpoint_idx" ON "notification_channels" USING btree ("endpoint");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DROP INDEX "notification_channels_endpoint_idx";
  ALTER TABLE "notification_channels" DROP COLUMN "endpoint";
  ALTER TABLE "notification_channels" DROP COLUMN "last_reminder_on";`)
}
