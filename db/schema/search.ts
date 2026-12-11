import { check, doublePrecision, date, index, integer, pgTable, smallint, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id, updatedAt } from "./_helpers";
import { contractKind, jobFamily } from "./enums";
import { users } from "./users";

/** Critères de recherche de l'étudiant (un par utilisateur). Pas d'adresse exacte : centre de la ville seulement. */
export const searchProfiles = pgTable(
  "search_profiles",
  {
    id: id(),
    userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
    kind: contractKind("kind").notNull(),
    durationMonths: smallint("duration_months"),
    startDate: date("start_date"),
    city: text("city").notNull(),
    /** Code postal de la commune (jamais d'adresse précise). Ajouté en phase 3. */
    postcode: text("postcode"),
    radiusKm: integer("radius_km").notNull(),
    sectors: text("sectors").array().notNull().default(sql`'{}'::text[]`),
    /** Centre approximatif de la ville (arrondi à 2 décimales côté application). */
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("search_profiles_radius_chk", sql`${t.radiusKm} between 1 and 200`),
    check("search_profiles_duration_chk", sql`${t.durationMonths} is null or ${t.durationMonths} between 1 and 36`),
  ],
);

/** Postes visés : 1 à 3 par profil (position 1, 2 ou 3 = maximum 3 lignes). */
export const searchProfileJobs = pgTable(
  "search_profile_jobs",
  {
    id: id(),
    searchProfileId: uuid("search_profile_id").notNull().references(() => searchProfiles.id, { onDelete: "cascade" }),
    /** Identifiant du référentiel de métiers (ex. code ROME). */
    jobRef: text("job_ref").notNull(),
    label: text("label").notNull(),
    family: jobFamily("family"),
    position: smallint("position").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check("search_profile_jobs_position_chk", sql`${t.position} between 1 and 3`),
    unique("search_profile_jobs_position_uq").on(t.searchProfileId, t.position),
    unique("search_profile_jobs_ref_uq").on(t.searchProfileId, t.jobRef),
    index("search_profile_jobs_profile_idx").on(t.searchProfileId),
  ],
);
