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

/**
 * Localisations visées : 1 à 3 par profil, chacune avec son rayon (ajouté après la phase 3).
 * Les colonnes `city`, `postcode`, `lat`, `lng`, `radius_km` de `search_profiles` restent et reflètent la
 * localisation n° 1 (« principale ») : on ne supprime pas de colonne, et `city` est NOT NULL.
 * Jamais d'adresse précise : commune, code postal, centre arrondi à ~1 km.
 */
export const searchLocations = pgTable(
  "search_locations",
  {
    id: id(),
    searchProfileId: uuid("search_profile_id").notNull().references(() => searchProfiles.id, { onDelete: "cascade" }),
    city: text("city").notNull(),
    postcode: text("postcode").notNull(),
    /** Code INSEE : évite de confondre deux communes de même nom et les doublons. */
    citycode: text("citycode"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    radiusKm: integer("radius_km").notNull(),
    position: smallint("position").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check("search_locations_radius_chk", sql`${t.radiusKm} between 1 and 200`),
    check("search_locations_position_chk", sql`${t.position} between 1 and 3`),
    unique("search_locations_position_uq").on(t.searchProfileId, t.position),
    index("search_locations_profile_idx").on(t.searchProfileId),
  ],
);
