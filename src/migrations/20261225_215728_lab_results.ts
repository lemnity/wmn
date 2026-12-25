import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_lab_documents_phase" AS ENUM('pregnancy', 'postpartum');
  CREATE TYPE "public"."enum_lab_documents_kind" AS ENUM('cbc', 'biochem', 'coag', 'thyroid', 'glucose', 'urine', 'other');
  CREATE TYPE "public"."enum_lab_documents_file_mime" AS ENUM('image/jpeg', 'application/pdf');
  CREATE TYPE "public"."enum_lab_values_phase" AS ENUM('pregnancy', 'postpartum');
  CREATE TYPE "public"."enum_lab_values_source" AS ENUM('manual', 'ocr_confirmed');
  ALTER TYPE "public"."enum_consents_type" ADD VALUE 'lab_ocr';
  CREATE TABLE "lab_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"taken_at" timestamp(3) with time zone NOT NULL,
  	"phase" "enum_lab_documents_phase" DEFAULT 'pregnancy' NOT NULL,
  	"week" numeric,
  	"kind" "enum_lab_documents_kind" DEFAULT 'other' NOT NULL,
  	"lab" varchar,
  	"note_encrypted" varchar,
  	"file_cipher" varchar,
  	"file_mime" "enum_lab_documents_file_mime",
  	"file_size" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "lab_values" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"document_id" integer,
  	"taken_at" timestamp(3) with time zone NOT NULL,
  	"phase" "enum_lab_values_phase" DEFAULT 'pregnancy' NOT NULL,
  	"week" numeric,
  	"indicator" varchar NOT NULL,
  	"value" numeric,
  	"value_text" varchar,
  	"unit" varchar,
  	"ref_low" numeric,
  	"ref_high" numeric,
  	"ref_text" varchar,
  	"source" "enum_lab_values_source" DEFAULT 'manual' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "lab_documents_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "lab_values_id" integer;
  ALTER TABLE "lab_documents" ADD CONSTRAINT "lab_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lab_values" ADD CONSTRAINT "lab_values_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "lab_values" ADD CONSTRAINT "lab_values_document_id_lab_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."lab_documents"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "lab_documents_user_idx" ON "lab_documents" USING btree ("user_id");
  CREATE INDEX "lab_documents_taken_at_idx" ON "lab_documents" USING btree ("taken_at");
  CREATE INDEX "lab_documents_phase_idx" ON "lab_documents" USING btree ("phase");
  CREATE INDEX "lab_documents_updated_at_idx" ON "lab_documents" USING btree ("updated_at");
  CREATE INDEX "lab_documents_created_at_idx" ON "lab_documents" USING btree ("created_at");
  CREATE INDEX "lab_values_user_idx" ON "lab_values" USING btree ("user_id");
  CREATE INDEX "lab_values_document_idx" ON "lab_values" USING btree ("document_id");
  CREATE INDEX "lab_values_taken_at_idx" ON "lab_values" USING btree ("taken_at");
  CREATE INDEX "lab_values_phase_idx" ON "lab_values" USING btree ("phase");
  CREATE INDEX "lab_values_indicator_idx" ON "lab_values" USING btree ("indicator");
  CREATE INDEX "lab_values_updated_at_idx" ON "lab_values" USING btree ("updated_at");
  CREATE INDEX "lab_values_created_at_idx" ON "lab_values" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lab_documents_fk" FOREIGN KEY ("lab_documents_id") REFERENCES "public"."lab_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lab_values_fk" FOREIGN KEY ("lab_values_id") REFERENCES "public"."lab_values"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_lab_documents_id_idx" ON "payload_locked_documents_rels" USING btree ("lab_documents_id");
  CREATE INDEX "payload_locked_documents_rels_lab_values_id_idx" ON "payload_locked_documents_rels" USING btree ("lab_values_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "lab_documents" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "lab_values" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "lab_documents" CASCADE;
  DROP TABLE "lab_values" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_lab_documents_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_lab_values_fk";
  
  ALTER TABLE "consents" ALTER COLUMN "type" SET DATA TYPE text;
  DROP TYPE "public"."enum_consents_type";
  CREATE TYPE "public"."enum_consents_type" AS ENUM('pd', 'health');
  ALTER TABLE "consents" ALTER COLUMN "type" SET DATA TYPE "public"."enum_consents_type" USING "type"::"public"."enum_consents_type";
  DROP INDEX "payload_locked_documents_rels_lab_documents_id_idx";
  DROP INDEX "payload_locked_documents_rels_lab_values_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "lab_documents_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "lab_values_id";
  DROP TYPE "public"."enum_lab_documents_phase";
  DROP TYPE "public"."enum_lab_documents_kind";
  DROP TYPE "public"."enum_lab_documents_file_mime";
  DROP TYPE "public"."enum_lab_values_phase";
  DROP TYPE "public"."enum_lab_values_source";`)
}
