CREATE TYPE "public"."account_role" AS ENUM('buyer', 'dealer');
CREATE TYPE "public"."analytics_event_source" AS ENUM('wa', 'site', 'direct');
CREATE TYPE "public"."analytics_event_type" AS ENUM('view', 'wa_tap', 'call_tap', 'share');
CREATE TYPE "public"."car_body_type" AS ENUM('hatchback', 'sedan', 'suv', 'muv', 'coupe', 'pickup', 'other');
CREATE TYPE "public"."car_photo_kind" AS ENUM('front', 'rear', 'left', 'right', 'interior', 'dashboard', 'odometer', 'engine', 'extra');
CREATE TYPE "public"."car_status" AS ENUM('draft', 'active', 'sold');
CREATE TYPE "public"."car_visibility" AS ENUM('public', 'link_only');
CREATE TYPE "public"."legal_reg_type" AS ENUM('gstin', 'cin', 'shop_act', 'udyam', 'llpin', 'pan', 'other');
CREATE TYPE "public"."plate_visibility" AS ENUM('shown', 'hidden');
CREATE TYPE "public"."price_band" AS ENUM('under-3', '3-6', '6-10', '10-20', '20-plus');
CREATE TYPE "public"."seller_type" AS ENUM('dealer', 'individual');
CREATE TYPE "public"."service_history" AS ENUM('full', 'partial', 'none');
CREATE TABLE "auth_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"channel" text NOT NULL,
	"identifier" text NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "car_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"car_id" uuid NOT NULL,
	"url" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"kind" "car_photo_kind" DEFAULT 'extra' NOT NULL
);

CREATE TABLE "cars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dealer_id" uuid NOT NULL,
	"reg_number" text NOT NULL,
	"show_reg_number" boolean DEFAULT true NOT NULL,
	"plate_visibility" "plate_visibility" DEFAULT 'shown' NOT NULL,
	"public_id" text,
	"public_slug" text,
	"make" text NOT NULL,
	"model" text NOT NULL,
	"variant" text,
	"body_type" "car_body_type" DEFAULT 'other' NOT NULL,
	"year" integer NOT NULL,
	"fuel" text NOT NULL,
	"transmission" text NOT NULL,
	"km_driven" integer NOT NULL,
	"owner_count" integer DEFAULT 1 NOT NULL,
	"price_inr" integer NOT NULL,
	"insurance_valid_till" date,
	"fitness_valid_till" date,
	"puc_valid_till" date,
	"tax_valid_till" date,
	"insurance_company" text,
	"registered_at" date,
	"registered_place" text,
	"rto_code" text,
	"manufacturing_month_yr" text,
	"rc_status" text,
	"rc_norms" text,
	"vehicle_class_desc" text,
	"seat_capacity" integer,
	"hypothecation" boolean,
	"financier" text,
	"rto_noc_issued" boolean,
	"owner_name" text,
	"owner_name_masked" text,
	"color" text,
	"keys_count" integer,
	"service_history" "service_history" DEFAULT 'none' NOT NULL,
	"accident_free" boolean,
	"pending_work" text,
	"pending_work_included_in_price" boolean,
	"reason_for_selling" text,
	"location_same_as_dealer" boolean DEFAULT true NOT NULL,
	"location_area" text,
	"location_address" text,
	"location_map_url" text,
	"status" "car_status" DEFAULT 'draft' NOT NULL,
	"visibility" "car_visibility" DEFAULT 'public' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cars_reg_number_format_chk" CHECK ("cars"."reg_number" ~ '^([A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}|[0-9]{2}BH[0-9]{4}[A-Z]{1,2})$'),
	CONSTRAINT "cars_price_non_negative_chk" CHECK ("cars"."price_inr" >= 0),
	CONSTRAINT "cars_km_non_negative_chk" CHECK ("cars"."km_driven" >= 0),
	CONSTRAINT "cars_owner_count_positive_chk" CHECK ("cars"."owner_count" >= 1)
);

CREATE TABLE "daily_car_stats" (
	"day" date NOT NULL,
	"dealer_id" uuid NOT NULL,
	"car_id" uuid NOT NULL,
	"source" "analytics_event_source" NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"unique_visitors" integer DEFAULT 0 NOT NULL,
	"wa_taps" integer DEFAULT 0 NOT NULL,
	"call_taps" integer DEFAULT 0 NOT NULL,
	"shares" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "daily_car_stats_pk" PRIMARY KEY("day","dealer_id","car_id","source")
);

CREATE TABLE "dealer_onboarding_drafts" (
	"user_id" text PRIMARY KEY NOT NULL,
	"draft" jsonb NOT NULL
);

CREATE TABLE "dealer_slug_redirects" (
	"old_slug" text PRIMARY KEY NOT NULL,
	"dealer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "dealer_verification_docs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dealer_id" uuid NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"data_base64" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "dealer_verification_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dealer_id" uuid NOT NULL,
	"action" text NOT NULL,
	"from_status" text NOT NULL,
	"to_status" text NOT NULL,
	"note" text,
	"actor_identifier" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "dealers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"contact_name" text DEFAULT '' NOT NULL,
	"phone" text NOT NULL,
	"whatsapp_number" text NOT NULL,
	"email" text,
	"show_phone_publicly" boolean DEFAULT true NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"pincode" text,
	"landmark" text,
	"map_url" text,
	"maps_url" text,
	"area" text NOT NULL,
	"about" text DEFAULT '' NOT NULL,
	"seller_type" "seller_type" DEFAULT 'dealer' NOT NULL,
	"logo_url" text,
	"cover_url" text,
	"established_year" integer,
	"hours" jsonb,
	"viewing_slot" jsonb,
	"appointment_only" boolean DEFAULT false NOT NULL,
	"specialities" jsonb,
	"services" jsonb,
	"languages" jsonb,
	"share_language" text DEFAULT 'en' NOT NULL,
	"notification_prefs" jsonb,
	"gstin" text,
	"trade_cert_no" text,
	"verification_doc_url" text,
	"verification_status" text DEFAULT 'not_submitted' NOT NULL,
	"verification_note" text,
	"legal_reg_type" "legal_reg_type",
	"legal_reg_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dealers_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "dealers_slug_unique" UNIQUE("slug")
);

CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dealer_id" uuid NOT NULL,
	"car_id" uuid NOT NULL,
	"type" "analytics_event_type" NOT NULL,
	"source" "analytics_event_source" DEFAULT 'direct' NOT NULL,
	"visitor_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"body_type" "car_body_type" DEFAULT 'other' NOT NULL,
	"make" text NOT NULL,
	"model" text NOT NULL,
	"price_band" "price_band" NOT NULL,
	"price_inr" integer NOT NULL
);

CREATE TABLE "phone_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" text NOT NULL,
	"role" "account_role" DEFAULT 'buyer' NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "phone_accounts_phone_unique" UNIQUE("phone")
);

CREATE TABLE "photo_blobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"dealer_id" uuid NOT NULL,
	"mime_type" text NOT NULL,
	"data_base64" text,
	"size_bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "rate_limit_buckets" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);

CREATE TABLE "search_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"visitor_id" text NOT NULL,
	"body_type" text,
	"make" text,
	"model" text,
	"budget_band" text,
	"result_count" integer DEFAULT 0 NOT NULL
);

ALTER TABLE "car_photos" ADD CONSTRAINT "car_photos_car_id_cars_id_fk" FOREIGN KEY ("car_id") REFERENCES "public"."cars"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "cars" ADD CONSTRAINT "cars_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "daily_car_stats" ADD CONSTRAINT "daily_car_stats_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "daily_car_stats" ADD CONSTRAINT "daily_car_stats_car_id_cars_id_fk" FOREIGN KEY ("car_id") REFERENCES "public"."cars"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "dealer_slug_redirects" ADD CONSTRAINT "dealer_slug_redirects_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "dealer_verification_docs" ADD CONSTRAINT "dealer_verification_docs_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "dealer_verification_logs" ADD CONSTRAINT "dealer_verification_logs_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "events" ADD CONSTRAINT "events_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "events" ADD CONSTRAINT "events_car_id_cars_id_fk" FOREIGN KEY ("car_id") REFERENCES "public"."cars"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "photo_blobs" ADD CONSTRAINT "photo_blobs_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;
CREATE INDEX "auth_challenges_identifier_idx" ON "auth_challenges" USING btree ("channel","identifier");
CREATE INDEX "car_photos_car_position_idx" ON "car_photos" USING btree ("car_id","position");
CREATE UNIQUE INDEX "cars_active_reg_number_uniq" ON "cars" USING btree ("reg_number") WHERE "cars"."status" = 'active';
CREATE UNIQUE INDEX "cars_active_public_slug_uniq" ON "cars" USING btree ("public_slug") WHERE "cars"."status" = 'active';
CREATE INDEX "cars_public_slug_idx" ON "cars" USING btree ("public_slug");
CREATE UNIQUE INDEX "cars_public_id_uniq" ON "cars" USING btree ("public_id") WHERE "cars"."public_id" IS NOT NULL;
CREATE INDEX "cars_public_browse_idx" ON "cars" USING btree ("status","visibility","created_at");
CREATE INDEX "cars_dealer_id_idx" ON "cars" USING btree ("dealer_id");
CREATE INDEX "daily_car_stats_dealer_day_idx" ON "daily_car_stats" USING btree ("dealer_id","day");
CREATE INDEX "daily_car_stats_car_day_idx" ON "daily_car_stats" USING btree ("car_id","day");
CREATE INDEX "dealer_slug_redirects_dealer_idx" ON "dealer_slug_redirects" USING btree ("dealer_id");
CREATE INDEX "dealer_verification_docs_dealer_idx" ON "dealer_verification_docs" USING btree ("dealer_id");
CREATE INDEX "dealer_verification_logs_dealer_created_idx" ON "dealer_verification_logs" USING btree ("dealer_id","created_at");
CREATE INDEX "events_dealer_created_idx" ON "events" USING btree ("dealer_id","created_at");
CREATE INDEX "events_view_dedup_idx" ON "events" USING btree ("car_id","visitor_id","type","created_at");
CREATE INDEX "events_created_at_idx" ON "events" USING btree ("created_at");
CREATE INDEX "phone_accounts_role_idx" ON "phone_accounts" USING btree ("role");
CREATE INDEX "photo_blobs_dealer_id_idx" ON "photo_blobs" USING btree ("dealer_id");
CREATE INDEX "rate_limit_buckets_expiry_idx" ON "rate_limit_buckets" USING btree ("expires_at");
CREATE INDEX "search_events_created_at_idx" ON "search_events" USING btree ("created_at");

-- Only the PuneGaadi server can access these tables. Clerk handles identities.
CREATE ROLE punegaadi_app NOLOGIN;
GRANT USAGE ON SCHEMA public TO punegaadi_app;
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'auth_challenges',
    'car_photos',
    'cars',
    'daily_car_stats',
    'dealer_onboarding_drafts',
    'dealer_slug_redirects',
    'dealer_verification_docs',
    'dealer_verification_logs',
    'dealers',
    'events',
    'phone_accounts',
    'photo_blobs',
    'rate_limit_buckets',
    'search_events'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated, PUBLIC', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO punegaadi_app', t);
    EXECUTE format('CREATE POLICY app_server ON public.%I FOR ALL TO punegaadi_app USING (true) WITH CHECK (true)', t);
  END LOOP;
END $$;
