import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_specialists_specializations" AS ENUM('doula', 'breastfeeding', 'psychologist', 'nanny', 'sleep', 'massage');
  CREATE TYPE "public"."enum_specialists_districts" AS ENUM('kalininsky', 'kurchatovsky', 'leninsky', 'metallurgichesky', 'sovetsky', 'traktorozavodsky', 'centralny', 'region');
  CREATE TYPE "public"."enum_specialists_formats" AS ENUM('visit', 'online', 'office');
  CREATE TYPE "public"."enum_specialists_status" AS ENUM('draft', 'published', 'hidden');
  CREATE TYPE "public"."enum_specialist_applications_specializations" AS ENUM('doula', 'breastfeeding', 'psychologist', 'nanny', 'sleep', 'massage');
  CREATE TYPE "public"."enum_specialist_applications_status" AS ENUM('new', 'in_review', 'accepted', 'rejected');
  CREATE TABLE "specialists_specializations" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_specialists_specializations",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "specialists_districts" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_specialists_districts",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "specialists_formats" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_specialists_formats",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "specialists" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"massage_non_medical" boolean DEFAULT false,
  	"about" varchar NOT NULL,
  	"education" varchar,
  	"experience_years" numeric,
  	"price_from" varchar,
  	"photo_id" integer,
  	"contacts_phone" varchar,
  	"contacts_vk" varchar,
  	"contacts_website" varchar,
  	"status" "enum_specialists_status" DEFAULT 'draft' NOT NULL,
  	"verified_at" timestamp(3) with time zone,
  	"verified_by_id" integer,
  	"verification_note" varchar,
  	"is_sponsored" boolean DEFAULT false,
  	"ad_advertiser" varchar,
  	"ad_erid" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "specialist_applications_specializations" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_specialist_applications_specializations",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "specialist_applications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"phone" varchar,
  	"email" varchar,
  	"about" varchar,
  	"status" "enum_specialist_applications_status" DEFAULT 'new' NOT NULL,
  	"editor_note" varchar,
  	"consent_at" timestamp(3) with time zone,
  	"ip_hash" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "specialists_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "specialist_applications_id" integer;
  ALTER TABLE "specialists_specializations" ADD CONSTRAINT "specialists_specializations_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."specialists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "specialists_districts" ADD CONSTRAINT "specialists_districts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."specialists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "specialists_formats" ADD CONSTRAINT "specialists_formats_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."specialists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "specialists" ADD CONSTRAINT "specialists_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "specialists" ADD CONSTRAINT "specialists_verified_by_id_users_id_fk" FOREIGN KEY ("verified_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "specialist_applications_specializations" ADD CONSTRAINT "specialist_applications_specializations_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."specialist_applications"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "specialists_specializations_order_idx" ON "specialists_specializations" USING btree ("order");
  CREATE INDEX "specialists_specializations_parent_idx" ON "specialists_specializations" USING btree ("parent_id");
  CREATE INDEX "specialists_specializations_value_idx" ON "specialists_specializations" USING btree ("value");
  CREATE INDEX "specialists_districts_order_idx" ON "specialists_districts" USING btree ("order");
  CREATE INDEX "specialists_districts_parent_idx" ON "specialists_districts" USING btree ("parent_id");
  CREATE INDEX "specialists_districts_value_idx" ON "specialists_districts" USING btree ("value");
  CREATE INDEX "specialists_formats_order_idx" ON "specialists_formats" USING btree ("order");
  CREATE INDEX "specialists_formats_parent_idx" ON "specialists_formats" USING btree ("parent_id");
  CREATE INDEX "specialists_formats_value_idx" ON "specialists_formats" USING btree ("value");
  CREATE UNIQUE INDEX "specialists_slug_idx" ON "specialists" USING btree ("slug");
  CREATE INDEX "specialists_photo_idx" ON "specialists" USING btree ("photo_id");
  CREATE INDEX "specialists_status_idx" ON "specialists" USING btree ("status");
  CREATE INDEX "specialists_verified_at_idx" ON "specialists" USING btree ("verified_at");
  CREATE INDEX "specialists_verified_by_idx" ON "specialists" USING btree ("verified_by_id");
  CREATE INDEX "specialists_is_sponsored_idx" ON "specialists" USING btree ("is_sponsored");
  CREATE INDEX "specialists_updated_at_idx" ON "specialists" USING btree ("updated_at");
  CREATE INDEX "specialists_created_at_idx" ON "specialists" USING btree ("created_at");
  CREATE INDEX "specialist_applications_specializations_order_idx" ON "specialist_applications_specializations" USING btree ("order");
  CREATE INDEX "specialist_applications_specializations_parent_idx" ON "specialist_applications_specializations" USING btree ("parent_id");
  CREATE INDEX "specialist_applications_status_idx" ON "specialist_applications" USING btree ("status");
  CREATE INDEX "specialist_applications_ip_hash_idx" ON "specialist_applications" USING btree ("ip_hash");
  CREATE INDEX "specialist_applications_updated_at_idx" ON "specialist_applications" USING btree ("updated_at");
  CREATE INDEX "specialist_applications_created_at_idx" ON "specialist_applications" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_specialists_fk" FOREIGN KEY ("specialists_id") REFERENCES "public"."specialists"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_specialist_applications_fk" FOREIGN KEY ("specialist_applications_id") REFERENCES "public"."specialist_applications"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_specialists_id_idx" ON "payload_locked_documents_rels" USING btree ("specialists_id");
  CREATE INDEX "payload_locked_documents_rels_specialist_applications_id_idx" ON "payload_locked_documents_rels" USING btree ("specialist_applications_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "specialists_specializations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "specialists_districts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "specialists_formats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "specialists" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "specialist_applications_specializations" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "specialist_applications" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "specialists_specializations" CASCADE;
  DROP TABLE "specialists_districts" CASCADE;
  DROP TABLE "specialists_formats" CASCADE;
  DROP TABLE "specialists" CASCADE;
  DROP TABLE "specialist_applications_specializations" CASCADE;
  DROP TABLE "specialist_applications" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_specialists_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_specialist_applications_fk";
  
  DROP INDEX "payload_locked_documents_rels_specialists_id_idx";
  DROP INDEX "payload_locked_documents_rels_specialist_applications_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "specialists_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "specialist_applications_id";
  DROP TYPE "public"."enum_specialists_specializations";
  DROP TYPE "public"."enum_specialists_districts";
  DROP TYPE "public"."enum_specialists_formats";
  DROP TYPE "public"."enum_specialists_status";
  DROP TYPE "public"."enum_specialist_applications_specializations";
  DROP TYPE "public"."enum_specialist_applications_status";`)
}
