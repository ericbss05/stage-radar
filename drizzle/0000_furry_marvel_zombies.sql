CREATE TYPE "public"."audit_event_type" AS ENUM('data_export_requested', 'account_deleted', 'consent_withdrawn', 'application_sent');--> statement-breakpoint
CREATE TYPE "public"."cache_outcome" AS ENUM('found', 'not_found');--> statement-breakpoint
CREATE TYPE "public"."consent_type" AS ENUM('cgu', 'profil', 'cv_analysis', 'analytics', 'newsletter_beta');--> statement-breakpoint
CREATE TYPE "public"."contact_kind" AS ENUM('person', 'generic');--> statement-breakpoint
CREATE TYPE "public"."contract_kind" AS ENUM('stage', 'alternance');--> statement-breakpoint
CREATE TYPE "public"."cv_status" AS ENUM('none', 'analyzing', 'analyzed');--> statement-breakpoint
CREATE TYPE "public"."job_family" AS ENUM('sales', 'marketing');--> statement-breakpoint
CREATE TYPE "public"."lookup_state" AS ENUM('pending', 'running', 'queued', 'ready', 'sent', 'no_contact', 'failed');--> statement-breakpoint
CREATE TYPE "public"."radar_status" AS ENUM('new', 'kept', 'ignored');--> statement-breakpoint
CREATE TYPE "public"."send_status" AS ENUM('queued', 'sent', 'delivered', 'bounced', 'failed');--> statement-breakpoint
CREATE TYPE "public"."site_status" AS ENUM('found', 'not_found', 'ambiguous');--> statement-breakpoint
CREATE TYPE "public"."suppression_reason" AS ENUM('recipient_request', 'company_request', 'bounce', 'complaint');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('verified', 'unverified', 'risky');--> statement-breakpoint
-- `waitlist` et `search_kind` existent déjà sur la base de développement (créées avant les migrations, par db:push) :
-- on les rend idempotentes pour que cette migration s'applique aussi bien sur une base vide que sur la base existante.
DO $$ BEGIN
	CREATE TYPE "public"."search_kind" AS ENUM('both', 'stage', 'alt');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_user_id" text NOT NULL,
	"email" text NOT NULL,
	"first_name" text,
	"onboarding_completed_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_user_id_unique" UNIQUE("clerk_user_id")
);
--> statement-breakpoint
CREATE TABLE "search_profile_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"search_profile_id" uuid NOT NULL,
	"job_ref" text NOT NULL,
	"label" text NOT NULL,
	"family" "job_family",
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "search_profile_jobs_position_uq" UNIQUE("search_profile_id","position"),
	CONSTRAINT "search_profile_jobs_ref_uq" UNIQUE("search_profile_id","job_ref"),
	CONSTRAINT "search_profile_jobs_position_chk" CHECK ("search_profile_jobs"."position" between 1 and 3)
);
--> statement-breakpoint
CREATE TABLE "search_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "contract_kind" NOT NULL,
	"duration_months" smallint,
	"start_date" date,
	"city" text NOT NULL,
	"radius_km" integer NOT NULL,
	"sectors" text[] DEFAULT '{}'::text[] NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "search_profiles_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "search_profiles_radius_chk" CHECK ("search_profiles"."radius_km" between 1 and 200),
	CONSTRAINT "search_profiles_duration_chk" CHECK ("search_profiles"."duration_months" is null or "search_profiles"."duration_months" between 1 and 36)
);
--> statement-breakpoint
CREATE TABLE "consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" "consent_type" NOT NULL,
	"granted" boolean NOT NULL,
	"text_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"send_applications" boolean DEFAULT false NOT NULL,
	"attach_cv" boolean DEFAULT false NOT NULL,
	"nightly_refresh" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "permissions_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "cv_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "cv_status" DEFAULT 'none' NOT NULL,
	"display_name" text,
	"analyzed_at" timestamp with time zone,
	"storage_key" text,
	"size_bytes" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cv_documents_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "cv_education" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"degree" text NOT NULL,
	"field" text,
	"end_year" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cv_experiences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"sector" text,
	"duration_months" smallint,
	"summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cv_languages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"language" text NOT NULL,
	"level" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cv_skills" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"label" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"siren" text NOT NULL,
	"name" text NOT NULL,
	"city" text,
	"naf_code" text,
	"naf_label" text,
	"headcount_band" text,
	"lat" double precision,
	"lng" double precision,
	"is_small" boolean DEFAULT false NOT NULL,
	"has_ft_signal" boolean DEFAULT false NOT NULL,
	"source" text NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "companies_siren_unique" UNIQUE("siren"),
	CONSTRAINT "companies_siren_chk" CHECK ("companies"."siren" ~ '^[0-9]{9}$')
);
--> statement-breakpoint
CREATE TABLE "company_sites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"siren" text NOT NULL,
	"url" text,
	"status" "site_status" NOT NULL,
	"resolved_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_sites_siren_unique" UNIQUE("siren"),
	CONSTRAINT "company_sites_url_chk" CHECK ("company_sites"."status" <> 'found' or "company_sites"."url" is not null)
);
--> statement-breakpoint
CREATE TABLE "radar_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"score_signal" real NOT NULL,
	"score_fit" real NOT NULL,
	"score_size" real NOT NULL,
	"score_proximity" real NOT NULL,
	"score" real NOT NULL,
	"reasons" text[] DEFAULT '{}'::text[] NOT NULL,
	"status" "radar_status" DEFAULT 'new' NOT NULL,
	"decided_at" timestamp with time zone,
	"is_fresh" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "radar_entries_user_company_uq" UNIQUE("user_id","company_id"),
	CONSTRAINT "radar_entries_scores_chk" CHECK ("radar_entries"."score_signal" between 0 and 1 and "radar_entries"."score_fit" between 0 and 1 and "radar_entries"."score_size" between 0 and 1 and "radar_entries"."score_proximity" between 0 and 1 and "radar_entries"."score" between 0 and 1)
);
--> statement-breakpoint
CREATE TABLE "contact_lookups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"radar_entry_id" uuid NOT NULL,
	"family" "job_family" NOT NULL,
	"state" "lookup_state" DEFAULT 'pending' NOT NULL,
	"contact_kind" "contact_kind",
	"role_label" text,
	"provider" text,
	"credits_used" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contact_lookups_entry_family_uq" UNIQUE("radar_entry_id","family"),
	CONSTRAINT "contact_lookups_credits_chk" CHECK ("contact_lookups"."credits_used" >= 0)
);
--> statement-breakpoint
CREATE TABLE "contacts_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"siren" text NOT NULL,
	"family" "job_family" NOT NULL,
	"outcome" "cache_outcome" NOT NULL,
	"contact_kind" "contact_kind",
	"role_label" text,
	"email_enc" text,
	"first_name_enc" text,
	"verification" "verification_status",
	"found_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"last_used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contacts_cache_siren_family_uq" UNIQUE("siren","family"),
	CONSTRAINT "contacts_cache_found_chk" CHECK ("contacts_cache"."outcome" <> 'found' or "contacts_cache"."email_enc" is not null)
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"cv_attached" boolean DEFAULT false NOT NULL,
	"status" "send_status" DEFAULT 'queued' NOT NULL,
	"provider_message_id" text,
	"sent_at" timestamp with time zone,
	"replied_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppression_list" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email_hash" text,
	"siren" text,
	"reason" "suppression_reason" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "suppression_target_chk" CHECK ("suppression_list"."email_hash" is not null or "suppression_list"."siren" is not null)
);
--> statement-breakpoint
CREATE TABLE "provider_credits" (
	"provider" text NOT NULL,
	"month" date NOT NULL,
	"used" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_credits_provider_month_pk" PRIMARY KEY("provider","month"),
	CONSTRAINT "provider_credits_chk" CHECK ("provider_credits"."used" >= 0)
);
--> statement-breakpoint
CREATE TABLE "quota_usage" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"lookups" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quota_usage_user_id_day_pk" PRIMARY KEY("user_id","day"),
	CONSTRAINT "quota_usage_chk" CHECK ("quota_usage"."lookups" >= 0)
);
--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"type" "audit_event_type" NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "waitlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"kind" "search_kind" DEFAULT 'both' NOT NULL,
	"source" text DEFAULT 'footer' NOT NULL,
	"consent_at" timestamp with time zone DEFAULT now() NOT NULL,
	"consent_text" text NOT NULL,
	"unsubscribe_token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"ip_hash" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "waitlist_email_unique" UNIQUE("email"),
	CONSTRAINT "waitlist_unsubscribe_token_unique" UNIQUE("unsubscribe_token")
);
--> statement-breakpoint
ALTER TABLE "search_profile_jobs" ADD CONSTRAINT "search_profile_jobs_search_profile_id_search_profiles_id_fk" FOREIGN KEY ("search_profile_id") REFERENCES "public"."search_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "search_profiles" ADD CONSTRAINT "search_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consents" ADD CONSTRAINT "consents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permissions" ADD CONSTRAINT "permissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cv_documents" ADD CONSTRAINT "cv_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cv_education" ADD CONSTRAINT "cv_education_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cv_experiences" ADD CONSTRAINT "cv_experiences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cv_languages" ADD CONSTRAINT "cv_languages_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cv_skills" ADD CONSTRAINT "cv_skills_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_sites" ADD CONSTRAINT "company_sites_siren_companies_siren_fk" FOREIGN KEY ("siren") REFERENCES "public"."companies"("siren") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_entries" ADD CONSTRAINT "radar_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_entries" ADD CONSTRAINT "radar_entries_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_lookups" ADD CONSTRAINT "contact_lookups_radar_entry_id_radar_entries_id_fk" FOREIGN KEY ("radar_entry_id") REFERENCES "public"."radar_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "applications" ADD CONSTRAINT "applications_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quota_usage" ADD CONSTRAINT "quota_usage_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "search_profile_jobs_profile_idx" ON "search_profile_jobs" USING btree ("search_profile_id");--> statement-breakpoint
CREATE INDEX "consents_user_type_idx" ON "consents" USING btree ("user_id","type","created_at");--> statement-breakpoint
CREATE INDEX "cv_education_user_idx" ON "cv_education" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "cv_experiences_user_idx" ON "cv_experiences" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "cv_languages_user_idx" ON "cv_languages" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "cv_skills_user_idx" ON "cv_skills" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "companies_naf_idx" ON "companies" USING btree ("naf_code");--> statement-breakpoint
CREATE INDEX "companies_fetched_idx" ON "companies" USING btree ("fetched_at");--> statement-breakpoint
CREATE INDEX "company_sites_status_idx" ON "company_sites" USING btree ("status");--> statement-breakpoint
CREATE INDEX "radar_entries_user_status_score_idx" ON "radar_entries" USING btree ("user_id","status","score" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "radar_entries_company_idx" ON "radar_entries" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "contact_lookups_state_idx" ON "contact_lookups" USING btree ("state");--> statement-breakpoint
CREATE INDEX "contacts_cache_expires_idx" ON "contacts_cache" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "applications_user_status_idx" ON "applications" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "applications_company_idx" ON "applications" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "applications_provider_msg_idx" ON "applications" USING btree ("provider_message_id");--> statement-breakpoint
CREATE INDEX "suppression_email_hash_idx" ON "suppression_list" USING btree ("email_hash");--> statement-breakpoint
CREATE INDEX "suppression_siren_idx" ON "suppression_list" USING btree ("siren");--> statement-breakpoint
CREATE INDEX "quota_usage_day_idx" ON "quota_usage" USING btree ("day");--> statement-breakpoint
CREATE INDEX "audit_events_user_idx" ON "audit_events" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "audit_events_type_date_idx" ON "audit_events" USING btree ("type","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "waitlist_ip_created_idx" ON "waitlist" USING btree ("ip_hash","created_at");