CREATE TABLE "search_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"search_profile_id" uuid NOT NULL,
	"city" text NOT NULL,
	"postcode" text NOT NULL,
	"citycode" text,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"radius_km" integer NOT NULL,
	"position" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "search_locations_position_uq" UNIQUE("search_profile_id","position"),
	CONSTRAINT "search_locations_radius_chk" CHECK ("search_locations"."radius_km" between 1 and 200),
	CONSTRAINT "search_locations_position_chk" CHECK ("search_locations"."position" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE "search_locations" ADD CONSTRAINT "search_locations_search_profile_id_search_profiles_id_fk" FOREIGN KEY ("search_profile_id") REFERENCES "public"."search_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "search_locations_profile_idx" ON "search_locations" USING btree ("search_profile_id");--> statement-breakpoint
-- Reprise des profils existants : leur ville unique devient la localisation n° 1 (aucune donnée supprimée).
INSERT INTO "search_locations" ("search_profile_id", "city", "postcode", "lat", "lng", "radius_km", "position")
SELECT "id", "city", "postcode", "lat", "lng", "radius_km", 1
FROM "search_profiles"
WHERE "city" <> '' AND "postcode" IS NOT NULL AND "lat" IS NOT NULL AND "lng" IS NOT NULL;
