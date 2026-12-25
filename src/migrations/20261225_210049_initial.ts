import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_maternities_services" AS ENUM('partner_birth', 'joint_stay', 'family_room', 'paid_contract', 'oms_no_referral', 'epidural', 'vertical_birth', 'nicu', 'perinatal_center');
  CREATE TYPE "public"."enum_maternities_district" AS ENUM('kalininsky', 'kurchatovsky', 'leninsky', 'metallurgichesky', 'sovetsky', 'traktorozavodsky', 'centralny', 'region');
  CREATE TYPE "public"."enum_excursion_requests_status" AS ENUM('new', 'confirmed', 'rejected');
  CREATE TYPE "public"."enum_events_type" AS ENUM('lecture', 'course', 'masterclass', 'webinar', 'forum', 'tour');
  CREATE TYPE "public"."enum_pregnancy_weeks_phase" AS ENUM('pregnancy', 'postpartum');
  CREATE TYPE "public"."enum_daily_tasks_phase" AS ENUM('pregnancy', 'postpartum');
  CREATE TYPE "public"."enum_daily_tasks_kind" AS ENUM('action', 'read', 'diary', 'prepare', 'selfcare');
  CREATE TYPE "public"."enum_daily_tips_phase" AS ENUM('pregnancy', 'postpartum');
  CREATE TYPE "public"."enum_red_flags_phase" AS ENUM('pregnancy', 'postpartum');
  CREATE TYPE "public"."enum_red_flags_urgency" AS ENUM('call_emergency', 'go_maternity', 'doctor_soon');
  CREATE TYPE "public"."enum_bag_items_category" AS ENUM('documents', 'mom_delivery', 'mom_ward', 'baby', 'discharge');
  CREATE TYPE "public"."enum_support_contacts_topics" AS ENUM('crisis', 'breastfeeding', 'psychology', 'sleep', 'legal', 'other');
  CREATE TYPE "public"."enum_support_contacts_kind" AS ENUM('nko', 'psychological', 'hotline', 'state', 'legal', 'community');
  CREATE TYPE "public"."enum_media_content_kind" AS ENUM('video', 'podcast');
  CREATE TYPE "public"."enum_users_stage" AS ENUM('pregnant', 'postpartum');
  CREATE TYPE "public"."enum_users_role" AS ENUM('user', 'maternity_staff', 'editor', 'admin');
  CREATE TYPE "public"."enum_consents_type" AS ENUM('pd', 'health');
  CREATE TYPE "public"."enum_diary_entries_phase" AS ENUM('pregnancy', 'postpartum');
  CREATE TYPE "public"."enum_diary_entries_mood" AS ENUM('great', 'good', 'ok', 'anxious', 'bad');
  CREATE TYPE "public"."enum_notification_channels_kind" AS ENUM('push', 'vk', 'email');
  CREATE TYPE "public"."enum_listings_type" AS ENUM('give', 'need', 'swap', 'sell');
  CREATE TYPE "public"."enum_listings_category" AS ENUM('baby_clothes', 'maternity_clothes', 'strollers', 'furniture', 'toys', 'feeding', 'hygiene', 'books', 'other');
  CREATE TYPE "public"."enum_listings_district" AS ENUM('kalininsky', 'kurchatovsky', 'leninsky', 'metallurgichesky', 'sovetsky', 'traktorozavodsky', 'centralny', 'region');
  CREATE TYPE "public"."enum_listings_contact_kind" AS ENUM('phone', 'vk');
  CREATE TYPE "public"."enum_listings_status" AS ENUM('pending', 'published', 'rejected', 'expired', 'closed');
  CREATE TYPE "public"."enum_listing_reports_reason" AS ENUM('forbidden_item', 'fraud', 'spam', 'offensive', 'other');
  CREATE TYPE "public"."enum_payments_kind" AS ENUM('pregnancy_once', 'monthly', 'event');
  CREATE TYPE "public"."enum_payments_status" AS ENUM('pending', 'waiting_for_capture', 'succeeded', 'canceled', 'refunded');
  CREATE TYPE "public"."enum_accesses_kind" AS ENUM('pregnancy_once', 'monthly');
  CREATE TABLE "maternities_phones" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"number" varchar NOT NULL,
  	"is_emergency" boolean DEFAULT false
  );
  
  CREATE TABLE "maternities_services" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_maternities_services",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "maternities_staff_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"name" varchar NOT NULL,
  	"position" varchar
  );
  
  CREATE TABLE "maternities" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"address" varchar NOT NULL,
  	"district" "enum_maternities_district" NOT NULL,
  	"video_url" varchar,
  	"content_updated_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "washing_periods" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"maternity_id" integer NOT NULL,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"ends_at" timestamp(3) with time zone NOT NULL,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "excursions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"maternity_id" integer NOT NULL,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"capacity" numeric NOT NULL,
  	"note" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "excursion_requests" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"excursion_id" integer NOT NULL,
  	"maternity_id" integer,
  	"name" varchar NOT NULL,
  	"phone" varchar NOT NULL,
  	"status" "enum_excursion_requests_status" DEFAULT 'new' NOT NULL,
  	"staff_comment" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"type" "enum_events_type" NOT NULL,
  	"description" varchar,
  	"starts_at" timestamp(3) with time zone NOT NULL,
  	"place" varchar NOT NULL,
  	"price" numeric DEFAULT 0,
  	"capacity" numeric,
  	"access_discount_percent" numeric,
  	"maternity_id" integer,
  	"external_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "event_registrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"event_id" integer NOT NULL,
  	"payment_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "pregnancy_weeks_checklist" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "pregnancy_weeks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phase" "enum_pregnancy_weeks_phase" DEFAULT 'pregnancy' NOT NULL,
  	"week" numeric NOT NULL,
  	"title" varchar NOT NULL,
  	"body" jsonb NOT NULL,
  	"reviewed_by" varchar,
  	"reviewed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "daily_tasks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phase" "enum_daily_tasks_phase" DEFAULT 'pregnancy' NOT NULL,
  	"week" numeric NOT NULL,
  	"day" numeric NOT NULL,
  	"text" varchar NOT NULL,
  	"kind" "enum_daily_tasks_kind" DEFAULT 'action' NOT NULL,
  	"link" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "daily_tips" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phase" "enum_daily_tips_phase" DEFAULT 'pregnancy' NOT NULL,
  	"week" numeric NOT NULL,
  	"day" numeric NOT NULL,
  	"text" varchar NOT NULL,
  	"source" varchar NOT NULL,
  	"reviewed_by" varchar,
  	"reviewed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "red_flags" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"phase" "enum_red_flags_phase" DEFAULT 'pregnancy' NOT NULL,
  	"title" varchar NOT NULL,
  	"description" varchar NOT NULL,
  	"urgency" "enum_red_flags_urgency" NOT NULL,
  	"order" numeric DEFAULT 0,
  	"reviewed_by" varchar,
  	"reviewed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "bag_items" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"category" "enum_bag_items_category" NOT NULL,
  	"note" varchar,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "support_contacts_topics" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_support_contacts_topics",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "support_contacts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"kind" "enum_support_contacts_kind" NOT NULL,
  	"description" varchar,
  	"phone" varchar,
  	"url" varchar,
  	"hours" varchar,
  	"show_in_quiet_mode" boolean DEFAULT true,
  	"order" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media_content" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"kind" "enum_media_content_kind" NOT NULL,
  	"description" varchar,
  	"url" varchar NOT NULL,
  	"cover_id" integer,
  	"duration_minutes" numeric,
  	"premium" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar,
  	"uploaded_by_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumbnail_url" varchar,
  	"sizes_thumbnail_width" numeric,
  	"sizes_thumbnail_height" numeric,
  	"sizes_thumbnail_mime_type" varchar,
  	"sizes_thumbnail_filesize" numeric,
  	"sizes_thumbnail_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"city" varchar DEFAULT 'Челябинск',
  	"stage" "enum_users_stage" DEFAULT 'pregnant' NOT NULL,
  	"due_date" timestamp(3) with time zone,
  	"birth_date" timestamp(3) with time zone,
  	"phone" varchar,
  	"vk_id" varchar,
  	"preferred_maternity_id" integer,
  	"quiet_mode" boolean DEFAULT false,
  	"role" "enum_users_role" DEFAULT 'user' NOT NULL,
  	"maternity_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "consents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"type" "enum_consents_type" NOT NULL,
  	"version" varchar NOT NULL,
  	"accepted_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "diary_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"phase" "enum_diary_entries_phase" DEFAULT 'pregnancy' NOT NULL,
  	"week" numeric,
  	"body_encrypted" varchar,
  	"mood" "enum_diary_entries_mood",
  	"ask_doctor" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "task_completions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"task_id" integer NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "notification_channels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"kind" "enum_notification_channels_kind" NOT NULL,
  	"payload" jsonb,
  	"enabled" boolean DEFAULT true,
  	"daily_reminder_at" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "listings" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"author_id" integer,
  	"type" "enum_listings_type" NOT NULL,
  	"price" numeric,
  	"category" "enum_listings_category" NOT NULL,
  	"title" varchar NOT NULL,
  	"body" varchar NOT NULL,
  	"district" "enum_listings_district" NOT NULL,
  	"contact_kind" "enum_listings_contact_kind" NOT NULL,
  	"contact_value" varchar NOT NULL,
  	"status" "enum_listings_status" DEFAULT 'pending' NOT NULL,
  	"rejection_reason" varchar,
  	"expires_at" timestamp(3) with time zone,
  	"expiry_reminder_sent_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "listings_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "listing_reports" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"listing_id" integer NOT NULL,
  	"reporter_id" integer,
  	"reason" "enum_listing_reports_reason" NOT NULL,
  	"comment" varchar,
  	"resolved" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"amount" numeric NOT NULL,
  	"kind" "enum_payments_kind" NOT NULL,
  	"event_id" integer,
  	"yookassa_id" varchar NOT NULL,
  	"status" "enum_payments_status" DEFAULT 'pending' NOT NULL,
  	"paid_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "accesses" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"kind" "enum_accesses_kind" NOT NULL,
  	"valid_until" timestamp(3) with time zone NOT NULL,
  	"payment_id" integer,
  	"auto_renew" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "login_codes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"email" varchar NOT NULL,
  	"code_hash" varchar NOT NULL,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"attempts" numeric DEFAULT 0 NOT NULL,
  	"ip_hash" varchar,
  	"used_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ai_quotas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"date" timestamp(3) with time zone NOT NULL,
  	"used" numeric DEFAULT 0 NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"maternities_id" integer,
  	"washing_periods_id" integer,
  	"excursions_id" integer,
  	"excursion_requests_id" integer,
  	"events_id" integer,
  	"event_registrations_id" integer,
  	"pregnancy_weeks_id" integer,
  	"daily_tasks_id" integer,
  	"daily_tips_id" integer,
  	"red_flags_id" integer,
  	"bag_items_id" integer,
  	"support_contacts_id" integer,
  	"media_content_id" integer,
  	"media_id" integer,
  	"users_id" integer,
  	"consents_id" integer,
  	"diary_entries_id" integer,
  	"task_completions_id" integer,
  	"notification_channels_id" integer,
  	"listings_id" integer,
  	"listing_reports_id" integer,
  	"payments_id" integer,
  	"accesses_id" integer,
  	"login_codes_id" integer,
  	"ai_quotas_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "maternities_phones" ADD CONSTRAINT "maternities_phones_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."maternities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "maternities_services" ADD CONSTRAINT "maternities_services_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."maternities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "maternities_staff_gallery" ADD CONSTRAINT "maternities_staff_gallery_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "maternities_staff_gallery" ADD CONSTRAINT "maternities_staff_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."maternities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "washing_periods" ADD CONSTRAINT "washing_periods_maternity_id_maternities_id_fk" FOREIGN KEY ("maternity_id") REFERENCES "public"."maternities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "excursions" ADD CONSTRAINT "excursions_maternity_id_maternities_id_fk" FOREIGN KEY ("maternity_id") REFERENCES "public"."maternities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "excursion_requests" ADD CONSTRAINT "excursion_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "excursion_requests" ADD CONSTRAINT "excursion_requests_excursion_id_excursions_id_fk" FOREIGN KEY ("excursion_id") REFERENCES "public"."excursions"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "excursion_requests" ADD CONSTRAINT "excursion_requests_maternity_id_maternities_id_fk" FOREIGN KEY ("maternity_id") REFERENCES "public"."maternities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "events" ADD CONSTRAINT "events_maternity_id_maternities_id_fk" FOREIGN KEY ("maternity_id") REFERENCES "public"."maternities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pregnancy_weeks_checklist" ADD CONSTRAINT "pregnancy_weeks_checklist_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pregnancy_weeks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "support_contacts_topics" ADD CONSTRAINT "support_contacts_topics_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."support_contacts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "media_content" ADD CONSTRAINT "media_content_cover_id_media_id_fk" FOREIGN KEY ("cover_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media" ADD CONSTRAINT "media_uploaded_by_id_users_id_fk" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_preferred_maternity_id_maternities_id_fk" FOREIGN KEY ("preferred_maternity_id") REFERENCES "public"."maternities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users" ADD CONSTRAINT "users_maternity_id_maternities_id_fk" FOREIGN KEY ("maternity_id") REFERENCES "public"."maternities"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "consents" ADD CONSTRAINT "consents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "diary_entries" ADD CONSTRAINT "diary_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "task_completions" ADD CONSTRAINT "task_completions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "task_completions" ADD CONSTRAINT "task_completions_task_id_daily_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."daily_tasks"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "notification_channels" ADD CONSTRAINT "notification_channels_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listings" ADD CONSTRAINT "listings_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listings_rels" ADD CONSTRAINT "listings_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "listings_rels" ADD CONSTRAINT "listings_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "listing_reports" ADD CONSTRAINT "listing_reports_reporter_id_users_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payments" ADD CONSTRAINT "payments_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accesses" ADD CONSTRAINT "accesses_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "accesses" ADD CONSTRAINT "accesses_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "ai_quotas" ADD CONSTRAINT "ai_quotas_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_maternities_fk" FOREIGN KEY ("maternities_id") REFERENCES "public"."maternities"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_washing_periods_fk" FOREIGN KEY ("washing_periods_id") REFERENCES "public"."washing_periods"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_excursions_fk" FOREIGN KEY ("excursions_id") REFERENCES "public"."excursions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_excursion_requests_fk" FOREIGN KEY ("excursion_requests_id") REFERENCES "public"."excursion_requests"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_event_registrations_fk" FOREIGN KEY ("event_registrations_id") REFERENCES "public"."event_registrations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pregnancy_weeks_fk" FOREIGN KEY ("pregnancy_weeks_id") REFERENCES "public"."pregnancy_weeks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_daily_tasks_fk" FOREIGN KEY ("daily_tasks_id") REFERENCES "public"."daily_tasks"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_daily_tips_fk" FOREIGN KEY ("daily_tips_id") REFERENCES "public"."daily_tips"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_red_flags_fk" FOREIGN KEY ("red_flags_id") REFERENCES "public"."red_flags"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_bag_items_fk" FOREIGN KEY ("bag_items_id") REFERENCES "public"."bag_items"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_support_contacts_fk" FOREIGN KEY ("support_contacts_id") REFERENCES "public"."support_contacts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_content_fk" FOREIGN KEY ("media_content_id") REFERENCES "public"."media_content"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_consents_fk" FOREIGN KEY ("consents_id") REFERENCES "public"."consents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_diary_entries_fk" FOREIGN KEY ("diary_entries_id") REFERENCES "public"."diary_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_task_completions_fk" FOREIGN KEY ("task_completions_id") REFERENCES "public"."task_completions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_notification_channels_fk" FOREIGN KEY ("notification_channels_id") REFERENCES "public"."notification_channels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_listings_fk" FOREIGN KEY ("listings_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_listing_reports_fk" FOREIGN KEY ("listing_reports_id") REFERENCES "public"."listing_reports"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payments_fk" FOREIGN KEY ("payments_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_accesses_fk" FOREIGN KEY ("accesses_id") REFERENCES "public"."accesses"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_login_codes_fk" FOREIGN KEY ("login_codes_id") REFERENCES "public"."login_codes"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ai_quotas_fk" FOREIGN KEY ("ai_quotas_id") REFERENCES "public"."ai_quotas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "maternities_phones_order_idx" ON "maternities_phones" USING btree ("_order");
  CREATE INDEX "maternities_phones_parent_id_idx" ON "maternities_phones" USING btree ("_parent_id");
  CREATE INDEX "maternities_services_order_idx" ON "maternities_services" USING btree ("order");
  CREATE INDEX "maternities_services_parent_idx" ON "maternities_services" USING btree ("parent_id");
  CREATE INDEX "maternities_staff_gallery_order_idx" ON "maternities_staff_gallery" USING btree ("_order");
  CREATE INDEX "maternities_staff_gallery_parent_id_idx" ON "maternities_staff_gallery" USING btree ("_parent_id");
  CREATE INDEX "maternities_staff_gallery_photo_idx" ON "maternities_staff_gallery" USING btree ("photo_id");
  CREATE UNIQUE INDEX "maternities_slug_idx" ON "maternities" USING btree ("slug");
  CREATE INDEX "maternities_district_idx" ON "maternities" USING btree ("district");
  CREATE INDEX "maternities_updated_at_idx" ON "maternities" USING btree ("updated_at");
  CREATE INDEX "maternities_created_at_idx" ON "maternities" USING btree ("created_at");
  CREATE INDEX "washing_periods_maternity_idx" ON "washing_periods" USING btree ("maternity_id");
  CREATE INDEX "washing_periods_starts_at_idx" ON "washing_periods" USING btree ("starts_at");
  CREATE INDEX "washing_periods_updated_at_idx" ON "washing_periods" USING btree ("updated_at");
  CREATE INDEX "washing_periods_created_at_idx" ON "washing_periods" USING btree ("created_at");
  CREATE INDEX "excursions_maternity_idx" ON "excursions" USING btree ("maternity_id");
  CREATE INDEX "excursions_starts_at_idx" ON "excursions" USING btree ("starts_at");
  CREATE INDEX "excursions_updated_at_idx" ON "excursions" USING btree ("updated_at");
  CREATE INDEX "excursions_created_at_idx" ON "excursions" USING btree ("created_at");
  CREATE INDEX "excursion_requests_user_idx" ON "excursion_requests" USING btree ("user_id");
  CREATE INDEX "excursion_requests_excursion_idx" ON "excursion_requests" USING btree ("excursion_id");
  CREATE INDEX "excursion_requests_maternity_idx" ON "excursion_requests" USING btree ("maternity_id");
  CREATE INDEX "excursion_requests_status_idx" ON "excursion_requests" USING btree ("status");
  CREATE INDEX "excursion_requests_updated_at_idx" ON "excursion_requests" USING btree ("updated_at");
  CREATE INDEX "excursion_requests_created_at_idx" ON "excursion_requests" USING btree ("created_at");
  CREATE INDEX "events_type_idx" ON "events" USING btree ("type");
  CREATE INDEX "events_starts_at_idx" ON "events" USING btree ("starts_at");
  CREATE INDEX "events_maternity_idx" ON "events" USING btree ("maternity_id");
  CREATE INDEX "events_updated_at_idx" ON "events" USING btree ("updated_at");
  CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");
  CREATE INDEX "event_registrations_user_idx" ON "event_registrations" USING btree ("user_id");
  CREATE INDEX "event_registrations_event_idx" ON "event_registrations" USING btree ("event_id");
  CREATE INDEX "event_registrations_payment_idx" ON "event_registrations" USING btree ("payment_id");
  CREATE INDEX "event_registrations_updated_at_idx" ON "event_registrations" USING btree ("updated_at");
  CREATE INDEX "event_registrations_created_at_idx" ON "event_registrations" USING btree ("created_at");
  CREATE INDEX "pregnancy_weeks_checklist_order_idx" ON "pregnancy_weeks_checklist" USING btree ("_order");
  CREATE INDEX "pregnancy_weeks_checklist_parent_id_idx" ON "pregnancy_weeks_checklist" USING btree ("_parent_id");
  CREATE INDEX "pregnancy_weeks_phase_idx" ON "pregnancy_weeks" USING btree ("phase");
  CREATE INDEX "pregnancy_weeks_week_idx" ON "pregnancy_weeks" USING btree ("week");
  CREATE INDEX "pregnancy_weeks_updated_at_idx" ON "pregnancy_weeks" USING btree ("updated_at");
  CREATE INDEX "pregnancy_weeks_created_at_idx" ON "pregnancy_weeks" USING btree ("created_at");
  CREATE UNIQUE INDEX "phase_week_idx" ON "pregnancy_weeks" USING btree ("phase","week");
  CREATE INDEX "daily_tasks_phase_idx" ON "daily_tasks" USING btree ("phase");
  CREATE INDEX "daily_tasks_week_idx" ON "daily_tasks" USING btree ("week");
  CREATE INDEX "daily_tasks_updated_at_idx" ON "daily_tasks" USING btree ("updated_at");
  CREATE INDEX "daily_tasks_created_at_idx" ON "daily_tasks" USING btree ("created_at");
  CREATE INDEX "daily_tips_phase_idx" ON "daily_tips" USING btree ("phase");
  CREATE INDEX "daily_tips_week_idx" ON "daily_tips" USING btree ("week");
  CREATE INDEX "daily_tips_updated_at_idx" ON "daily_tips" USING btree ("updated_at");
  CREATE INDEX "daily_tips_created_at_idx" ON "daily_tips" USING btree ("created_at");
  CREATE INDEX "red_flags_phase_idx" ON "red_flags" USING btree ("phase");
  CREATE INDEX "red_flags_updated_at_idx" ON "red_flags" USING btree ("updated_at");
  CREATE INDEX "red_flags_created_at_idx" ON "red_flags" USING btree ("created_at");
  CREATE INDEX "bag_items_updated_at_idx" ON "bag_items" USING btree ("updated_at");
  CREATE INDEX "bag_items_created_at_idx" ON "bag_items" USING btree ("created_at");
  CREATE INDEX "support_contacts_topics_order_idx" ON "support_contacts_topics" USING btree ("order");
  CREATE INDEX "support_contacts_topics_parent_idx" ON "support_contacts_topics" USING btree ("parent_id");
  CREATE INDEX "support_contacts_updated_at_idx" ON "support_contacts" USING btree ("updated_at");
  CREATE INDEX "support_contacts_created_at_idx" ON "support_contacts" USING btree ("created_at");
  CREATE INDEX "media_content_cover_idx" ON "media_content" USING btree ("cover_id");
  CREATE INDEX "media_content_premium_idx" ON "media_content" USING btree ("premium");
  CREATE INDEX "media_content_updated_at_idx" ON "media_content" USING btree ("updated_at");
  CREATE INDEX "media_content_created_at_idx" ON "media_content" USING btree ("created_at");
  CREATE INDEX "media_uploaded_by_idx" ON "media" USING btree ("uploaded_by_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumbnail_sizes_thumbnail_filename_idx" ON "media" USING btree ("sizes_thumbnail_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "users_vk_id_idx" ON "users" USING btree ("vk_id");
  CREATE INDEX "users_preferred_maternity_idx" ON "users" USING btree ("preferred_maternity_id");
  CREATE INDEX "users_maternity_idx" ON "users" USING btree ("maternity_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "consents_user_idx" ON "consents" USING btree ("user_id");
  CREATE INDEX "consents_updated_at_idx" ON "consents" USING btree ("updated_at");
  CREATE INDEX "consents_created_at_idx" ON "consents" USING btree ("created_at");
  CREATE INDEX "diary_entries_user_idx" ON "diary_entries" USING btree ("user_id");
  CREATE INDEX "diary_entries_date_idx" ON "diary_entries" USING btree ("date");
  CREATE INDEX "diary_entries_phase_idx" ON "diary_entries" USING btree ("phase");
  CREATE INDEX "diary_entries_ask_doctor_idx" ON "diary_entries" USING btree ("ask_doctor");
  CREATE INDEX "diary_entries_updated_at_idx" ON "diary_entries" USING btree ("updated_at");
  CREATE INDEX "diary_entries_created_at_idx" ON "diary_entries" USING btree ("created_at");
  CREATE INDEX "task_completions_user_idx" ON "task_completions" USING btree ("user_id");
  CREATE INDEX "task_completions_task_idx" ON "task_completions" USING btree ("task_id");
  CREATE INDEX "task_completions_date_idx" ON "task_completions" USING btree ("date");
  CREATE INDEX "task_completions_updated_at_idx" ON "task_completions" USING btree ("updated_at");
  CREATE INDEX "task_completions_created_at_idx" ON "task_completions" USING btree ("created_at");
  CREATE INDEX "notification_channels_user_idx" ON "notification_channels" USING btree ("user_id");
  CREATE INDEX "notification_channels_updated_at_idx" ON "notification_channels" USING btree ("updated_at");
  CREATE INDEX "notification_channels_created_at_idx" ON "notification_channels" USING btree ("created_at");
  CREATE INDEX "listings_author_idx" ON "listings" USING btree ("author_id");
  CREATE INDEX "listings_type_idx" ON "listings" USING btree ("type");
  CREATE INDEX "listings_category_idx" ON "listings" USING btree ("category");
  CREATE INDEX "listings_district_idx" ON "listings" USING btree ("district");
  CREATE INDEX "listings_status_idx" ON "listings" USING btree ("status");
  CREATE INDEX "listings_expires_at_idx" ON "listings" USING btree ("expires_at");
  CREATE INDEX "listings_updated_at_idx" ON "listings" USING btree ("updated_at");
  CREATE INDEX "listings_created_at_idx" ON "listings" USING btree ("created_at");
  CREATE INDEX "listings_rels_order_idx" ON "listings_rels" USING btree ("order");
  CREATE INDEX "listings_rels_parent_idx" ON "listings_rels" USING btree ("parent_id");
  CREATE INDEX "listings_rels_path_idx" ON "listings_rels" USING btree ("path");
  CREATE INDEX "listings_rels_media_id_idx" ON "listings_rels" USING btree ("media_id");
  CREATE INDEX "listing_reports_listing_idx" ON "listing_reports" USING btree ("listing_id");
  CREATE INDEX "listing_reports_reporter_idx" ON "listing_reports" USING btree ("reporter_id");
  CREATE INDEX "listing_reports_resolved_idx" ON "listing_reports" USING btree ("resolved");
  CREATE INDEX "listing_reports_updated_at_idx" ON "listing_reports" USING btree ("updated_at");
  CREATE INDEX "listing_reports_created_at_idx" ON "listing_reports" USING btree ("created_at");
  CREATE INDEX "payments_user_idx" ON "payments" USING btree ("user_id");
  CREATE INDEX "payments_event_idx" ON "payments" USING btree ("event_id");
  CREATE UNIQUE INDEX "payments_yookassa_id_idx" ON "payments" USING btree ("yookassa_id");
  CREATE INDEX "payments_status_idx" ON "payments" USING btree ("status");
  CREATE INDEX "payments_updated_at_idx" ON "payments" USING btree ("updated_at");
  CREATE INDEX "payments_created_at_idx" ON "payments" USING btree ("created_at");
  CREATE INDEX "accesses_user_idx" ON "accesses" USING btree ("user_id");
  CREATE INDEX "accesses_valid_until_idx" ON "accesses" USING btree ("valid_until");
  CREATE INDEX "accesses_payment_idx" ON "accesses" USING btree ("payment_id");
  CREATE INDEX "accesses_updated_at_idx" ON "accesses" USING btree ("updated_at");
  CREATE INDEX "accesses_created_at_idx" ON "accesses" USING btree ("created_at");
  CREATE INDEX "login_codes_email_idx" ON "login_codes" USING btree ("email");
  CREATE INDEX "login_codes_expires_at_idx" ON "login_codes" USING btree ("expires_at");
  CREATE INDEX "login_codes_ip_hash_idx" ON "login_codes" USING btree ("ip_hash");
  CREATE INDEX "login_codes_updated_at_idx" ON "login_codes" USING btree ("updated_at");
  CREATE INDEX "login_codes_created_at_idx" ON "login_codes" USING btree ("created_at");
  CREATE INDEX "ai_quotas_user_idx" ON "ai_quotas" USING btree ("user_id");
  CREATE INDEX "ai_quotas_updated_at_idx" ON "ai_quotas" USING btree ("updated_at");
  CREATE INDEX "ai_quotas_created_at_idx" ON "ai_quotas" USING btree ("created_at");
  CREATE UNIQUE INDEX "user_date_idx" ON "ai_quotas" USING btree ("user_id","date");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_maternities_id_idx" ON "payload_locked_documents_rels" USING btree ("maternities_id");
  CREATE INDEX "payload_locked_documents_rels_washing_periods_id_idx" ON "payload_locked_documents_rels" USING btree ("washing_periods_id");
  CREATE INDEX "payload_locked_documents_rels_excursions_id_idx" ON "payload_locked_documents_rels" USING btree ("excursions_id");
  CREATE INDEX "payload_locked_documents_rels_excursion_requests_id_idx" ON "payload_locked_documents_rels" USING btree ("excursion_requests_id");
  CREATE INDEX "payload_locked_documents_rels_events_id_idx" ON "payload_locked_documents_rels" USING btree ("events_id");
  CREATE INDEX "payload_locked_documents_rels_event_registrations_id_idx" ON "payload_locked_documents_rels" USING btree ("event_registrations_id");
  CREATE INDEX "payload_locked_documents_rels_pregnancy_weeks_id_idx" ON "payload_locked_documents_rels" USING btree ("pregnancy_weeks_id");
  CREATE INDEX "payload_locked_documents_rels_daily_tasks_id_idx" ON "payload_locked_documents_rels" USING btree ("daily_tasks_id");
  CREATE INDEX "payload_locked_documents_rels_daily_tips_id_idx" ON "payload_locked_documents_rels" USING btree ("daily_tips_id");
  CREATE INDEX "payload_locked_documents_rels_red_flags_id_idx" ON "payload_locked_documents_rels" USING btree ("red_flags_id");
  CREATE INDEX "payload_locked_documents_rels_bag_items_id_idx" ON "payload_locked_documents_rels" USING btree ("bag_items_id");
  CREATE INDEX "payload_locked_documents_rels_support_contacts_id_idx" ON "payload_locked_documents_rels" USING btree ("support_contacts_id");
  CREATE INDEX "payload_locked_documents_rels_media_content_id_idx" ON "payload_locked_documents_rels" USING btree ("media_content_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_consents_id_idx" ON "payload_locked_documents_rels" USING btree ("consents_id");
  CREATE INDEX "payload_locked_documents_rels_diary_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("diary_entries_id");
  CREATE INDEX "payload_locked_documents_rels_task_completions_id_idx" ON "payload_locked_documents_rels" USING btree ("task_completions_id");
  CREATE INDEX "payload_locked_documents_rels_notification_channels_id_idx" ON "payload_locked_documents_rels" USING btree ("notification_channels_id");
  CREATE INDEX "payload_locked_documents_rels_listings_id_idx" ON "payload_locked_documents_rels" USING btree ("listings_id");
  CREATE INDEX "payload_locked_documents_rels_listing_reports_id_idx" ON "payload_locked_documents_rels" USING btree ("listing_reports_id");
  CREATE INDEX "payload_locked_documents_rels_payments_id_idx" ON "payload_locked_documents_rels" USING btree ("payments_id");
  CREATE INDEX "payload_locked_documents_rels_accesses_id_idx" ON "payload_locked_documents_rels" USING btree ("accesses_id");
  CREATE INDEX "payload_locked_documents_rels_login_codes_id_idx" ON "payload_locked_documents_rels" USING btree ("login_codes_id");
  CREATE INDEX "payload_locked_documents_rels_ai_quotas_id_idx" ON "payload_locked_documents_rels" USING btree ("ai_quotas_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "maternities_phones" CASCADE;
  DROP TABLE "maternities_services" CASCADE;
  DROP TABLE "maternities_staff_gallery" CASCADE;
  DROP TABLE "maternities" CASCADE;
  DROP TABLE "washing_periods" CASCADE;
  DROP TABLE "excursions" CASCADE;
  DROP TABLE "excursion_requests" CASCADE;
  DROP TABLE "events" CASCADE;
  DROP TABLE "event_registrations" CASCADE;
  DROP TABLE "pregnancy_weeks_checklist" CASCADE;
  DROP TABLE "pregnancy_weeks" CASCADE;
  DROP TABLE "daily_tasks" CASCADE;
  DROP TABLE "daily_tips" CASCADE;
  DROP TABLE "red_flags" CASCADE;
  DROP TABLE "bag_items" CASCADE;
  DROP TABLE "support_contacts_topics" CASCADE;
  DROP TABLE "support_contacts" CASCADE;
  DROP TABLE "media_content" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "consents" CASCADE;
  DROP TABLE "diary_entries" CASCADE;
  DROP TABLE "task_completions" CASCADE;
  DROP TABLE "notification_channels" CASCADE;
  DROP TABLE "listings" CASCADE;
  DROP TABLE "listings_rels" CASCADE;
  DROP TABLE "listing_reports" CASCADE;
  DROP TABLE "payments" CASCADE;
  DROP TABLE "accesses" CASCADE;
  DROP TABLE "login_codes" CASCADE;
  DROP TABLE "ai_quotas" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_maternities_services";
  DROP TYPE "public"."enum_maternities_district";
  DROP TYPE "public"."enum_excursion_requests_status";
  DROP TYPE "public"."enum_events_type";
  DROP TYPE "public"."enum_pregnancy_weeks_phase";
  DROP TYPE "public"."enum_daily_tasks_phase";
  DROP TYPE "public"."enum_daily_tasks_kind";
  DROP TYPE "public"."enum_daily_tips_phase";
  DROP TYPE "public"."enum_red_flags_phase";
  DROP TYPE "public"."enum_red_flags_urgency";
  DROP TYPE "public"."enum_bag_items_category";
  DROP TYPE "public"."enum_support_contacts_topics";
  DROP TYPE "public"."enum_support_contacts_kind";
  DROP TYPE "public"."enum_media_content_kind";
  DROP TYPE "public"."enum_users_stage";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_consents_type";
  DROP TYPE "public"."enum_diary_entries_phase";
  DROP TYPE "public"."enum_diary_entries_mood";
  DROP TYPE "public"."enum_notification_channels_kind";
  DROP TYPE "public"."enum_listings_type";
  DROP TYPE "public"."enum_listings_category";
  DROP TYPE "public"."enum_listings_district";
  DROP TYPE "public"."enum_listings_contact_kind";
  DROP TYPE "public"."enum_listings_status";
  DROP TYPE "public"."enum_listing_reports_reason";
  DROP TYPE "public"."enum_payments_kind";
  DROP TYPE "public"."enum_payments_status";
  DROP TYPE "public"."enum_accesses_kind";`)
}
