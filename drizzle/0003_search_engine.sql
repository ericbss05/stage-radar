CREATE TABLE "company_analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"siren" text NOT NULL,
	"version" text NOT NULL,
	"summary" jsonb,
	"model" text,
	"source_urls" text[] NOT NULL,
	"content_hash" text NOT NULL,
	"screenshot_key" text,
	"low_confidence" boolean DEFAULT false NOT NULL,
	"analyzed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	CONSTRAINT "company_analyses_siren_version_uq" UNIQUE("siren","version")
);
--> statement-breakpoint
CREATE TABLE "company_enrichments" (
	"siren" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "company_signals" (
	"siret" text NOT NULL,
	"source" text NOT NULL,
	"code" text DEFAULT '' NOT NULL,
	"hiring_potential" real,
	"is_lba" boolean DEFAULT false NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "company_signals_siret_source_code_pk" PRIMARY KEY("siret","source","code")
);
--> statement-breakpoint
CREATE TABLE "establishments" (
	"siret" text PRIMARY KEY NOT NULL,
	"siren" text NOT NULL,
	"name" text NOT NULL,
	"enseigne" text,
	"naf" text,
	"categorie_juridique" text,
	"headcount_code" text,
	"address" text,
	"postcode" text,
	"commune_code" text,
	"city" text,
	"lat" double precision,
	"lng" double precision,
	"closed" boolean DEFAULT false NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "establishments_siret_chk" CHECK ("establishments"."siret" ~ '^[0-9]{14}$')
);
--> statement-breakpoint
CREATE TABLE "excluded_establishments" (
	"siret_hash" text PRIMARY KEY NOT NULL,
	"reason" text NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exposures" (
	"user_id" uuid NOT NULL,
	"siren" text NOT NULL,
	"siret" text NOT NULL,
	"day" date NOT NULL,
	"shown_at" timestamp with time zone DEFAULT now() NOT NULL,
	"action" text,
	CONSTRAINT "exposures_user_id_siren_pk" PRIMARY KEY("user_id","siren")
);
--> statement-breakpoint
CREATE TABLE "provider_usage" (
	"provider" text NOT NULL,
	"period" text NOT NULL,
	"used" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provider_usage_provider_period_pk" PRIMARY KEY("provider","period")
);
--> statement-breakpoint
CREATE TABLE "query_units" (
	"key" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"params" jsonb NOT NULL,
	"status" text DEFAULT 'idle' NOT NULL,
	"lease_until" timestamp with time zone,
	"fetched_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"refresh_started_at" timestamp with time zone,
	"next_page" integer,
	"cursor" text,
	"saturated" boolean DEFAULT false NOT NULL,
	"total_hits" integer,
	"parent_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "query_units_status_chk" CHECK ("query_units"."status" in ('idle','running','done','partial','failed'))
);
--> statement-breakpoint
CREATE TABLE "radar_results" (
	"radar_id" uuid NOT NULL,
	"siret" text NOT NULL,
	"score" integer NOT NULL,
	"breakdown" jsonb NOT NULL,
	"score_version" integer NOT NULL,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "radar_results_radar_id_siret_pk" PRIMARY KEY("radar_id","siret"),
	CONSTRAINT "radar_results_score_chk" CHECK ("radar_results"."score" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "radar_units" (
	"radar_id" uuid NOT NULL,
	"unit_key" text NOT NULL,
	CONSTRAINT "radar_units_radar_id_unit_key_pk" PRIMARY KEY("radar_id","unit_key")
);
--> statement-breakpoint
CREATE TABLE "radars" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"spec_hash" text NOT NULL,
	"spec" jsonb NOT NULL,
	"status" text DEFAULT 'planning' NOT NULL,
	"last_run_at" timestamp with time zone,
	"last_active_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "radars_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "unit_results" (
	"unit_key" text NOT NULL,
	"siret" text NOT NULL,
	"rank_in_source" integer,
	"raw_signal" jsonb NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "unit_results_unit_key_siret_pk" PRIMARY KEY("unit_key","siret")
);
--> statement-breakpoint
ALTER TABLE "company_sites" ADD COLUMN "method" text;--> statement-breakpoint
ALTER TABLE "company_sites" ADD COLUMN "evidence" jsonb;--> statement-breakpoint
ALTER TABLE "company_sites" ADD COLUMN "place_id" text;--> statement-breakpoint
ALTER TABLE "company_sites" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "company_analyses" ADD CONSTRAINT "company_analyses_siren_companies_siren_fk" FOREIGN KEY ("siren") REFERENCES "public"."companies"("siren") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_enrichments" ADD CONSTRAINT "company_enrichments_siren_companies_siren_fk" FOREIGN KEY ("siren") REFERENCES "public"."companies"("siren") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "company_signals" ADD CONSTRAINT "company_signals_siret_establishments_siret_fk" FOREIGN KEY ("siret") REFERENCES "public"."establishments"("siret") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "establishments" ADD CONSTRAINT "establishments_siren_companies_siren_fk" FOREIGN KEY ("siren") REFERENCES "public"."companies"("siren") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exposures" ADD CONSTRAINT "exposures_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_results" ADD CONSTRAINT "radar_results_radar_id_radars_id_fk" FOREIGN KEY ("radar_id") REFERENCES "public"."radars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_results" ADD CONSTRAINT "radar_results_siret_establishments_siret_fk" FOREIGN KEY ("siret") REFERENCES "public"."establishments"("siret") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_units" ADD CONSTRAINT "radar_units_radar_id_radars_id_fk" FOREIGN KEY ("radar_id") REFERENCES "public"."radars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radar_units" ADD CONSTRAINT "radar_units_unit_key_query_units_key_fk" FOREIGN KEY ("unit_key") REFERENCES "public"."query_units"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "radars" ADD CONSTRAINT "radars_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unit_results" ADD CONSTRAINT "unit_results_unit_key_query_units_key_fk" FOREIGN KEY ("unit_key") REFERENCES "public"."query_units"("key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "establishments_siren_idx" ON "establishments" USING btree ("siren");--> statement-breakpoint
CREATE INDEX "exposures_user_day_idx" ON "exposures" USING btree ("user_id","day");--> statement-breakpoint
CREATE INDEX "exposures_siren_idx" ON "exposures" USING btree ("siren","shown_at");--> statement-breakpoint
CREATE INDEX "query_units_expires_idx" ON "query_units" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "radar_results_score_idx" ON "radar_results" USING btree ("radar_id","score" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "radar_units_unit_idx" ON "radar_units" USING btree ("unit_key");--> statement-breakpoint
CREATE INDEX "unit_results_siret_idx" ON "unit_results" USING btree ("siret");