import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_specialist_slots_format" AS ENUM('visit', 'online', 'office');
  CREATE TYPE "public"."enum_specialist_bookings_format" AS ENUM('visit', 'online', 'office');
  CREATE TYPE "public"."enum_specialist_bookings_status" AS ENUM('new', 'confirmed', 'declined', 'cancelled');
  CREATE TABLE "specialist_slots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"specialist_id" integer NOT NULL,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"duration_minutes" numeric DEFAULT 60 NOT NULL,
  	"format" "enum_specialist_slots_format" NOT NULL,
  	"blocked" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "specialist_bookings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"slot_id" integer NOT NULL,
  	"specialist_id" integer,
  	"slot_at" timestamp(3) with time zone,
  	"format" "enum_specialist_bookings_format",
  	"name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"comment" varchar,
  	"status" "enum_specialist_bookings_status" DEFAULT 'new' NOT NULL,
  	"sharing_consent_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "specialist_slots_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "specialist_bookings_id" integer;
  ALTER TABLE "specialist_slots" ADD CONSTRAINT "specialist_slots_specialist_id_specialists_id_fk" FOREIGN KEY ("specialist_id") REFERENCES "public"."specialists"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "specialist_bookings" ADD CONSTRAINT "specialist_bookings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "specialist_bookings" ADD CONSTRAINT "specialist_bookings_slot_id_specialist_slots_id_fk" FOREIGN KEY ("slot_id") REFERENCES "public"."specialist_slots"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "specialist_bookings" ADD CONSTRAINT "specialist_bookings_specialist_id_specialists_id_fk" FOREIGN KEY ("specialist_id") REFERENCES "public"."specialists"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "specialist_slots_specialist_idx" ON "specialist_slots" USING btree ("specialist_id");
  CREATE INDEX "specialist_slots_starts_at_idx" ON "specialist_slots" USING btree ("starts_at");
  CREATE INDEX "specialist_slots_updated_at_idx" ON "specialist_slots" USING btree ("updated_at");
  CREATE INDEX "specialist_slots_created_at_idx" ON "specialist_slots" USING btree ("created_at");
  CREATE INDEX "specialist_bookings_user_idx" ON "specialist_bookings" USING btree ("user_id");
  CREATE INDEX "specialist_bookings_slot_idx" ON "specialist_bookings" USING btree ("slot_id");
  CREATE INDEX "specialist_bookings_specialist_idx" ON "specialist_bookings" USING btree ("specialist_id");
  CREATE INDEX "specialist_bookings_slot_at_idx" ON "specialist_bookings" USING btree ("slot_at");
  CREATE INDEX "specialist_bookings_status_idx" ON "specialist_bookings" USING btree ("status");
  CREATE INDEX "specialist_bookings_updated_at_idx" ON "specialist_bookings" USING btree ("updated_at");
  CREATE INDEX "specialist_bookings_created_at_idx" ON "specialist_bookings" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_specialist_slots_fk" FOREIGN KEY ("specialist_slots_id") REFERENCES "public"."specialist_slots"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_specialist_bookings_fk" FOREIGN KEY ("specialist_bookings_id") REFERENCES "public"."specialist_bookings"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_specialist_slots_id_idx" ON "payload_locked_documents_rels" USING btree ("specialist_slots_id");
  CREATE INDEX "payload_locked_documents_rels_specialist_bookings_id_idx" ON "payload_locked_documents_rels" USING btree ("specialist_bookings_id");`)

  // Одна живая запись на окно — страховка к advisory-lock в hooks/specialistBookings.ts.
  // Частичный индекс Payload в конфиге не описывает, поэтому он только здесь (в снапшот не попадает).
  await db.execute(sql`
  CREATE UNIQUE INDEX "specialist_bookings_active_slot_uniq" ON "specialist_bookings" USING btree ("slot_id") WHERE "status" IN ('new', 'confirmed');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`DROP INDEX IF EXISTS "specialist_bookings_active_slot_uniq";`)
  await db.execute(sql`
   ALTER TABLE "specialist_slots" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "specialist_bookings" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "specialist_slots" CASCADE;
  DROP TABLE "specialist_bookings" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_specialist_slots_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_specialist_bookings_fk";
  
  DROP INDEX "payload_locked_documents_rels_specialist_slots_id_idx";
  DROP INDEX "payload_locked_documents_rels_specialist_bookings_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "specialist_slots_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "specialist_bookings_id";
  DROP TYPE "public"."enum_specialist_slots_format";
  DROP TYPE "public"."enum_specialist_bookings_format";
  DROP TYPE "public"."enum_specialist_bookings_status";`)
}
