import { boolean, check, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, real, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id, tstz, updatedAt } from "./_helpers";
import { companies } from "./companies";
import { users } from "./users";

/**
 * Moteur de recherche (dossier §12). Migration additive : `companies` (une ligne par SIREN) reste
 * l'entité juridique ; `establishments` (une ligne par SIRET) porte la fiche fusionnée.
 */
export const radars = pgTable("radars", {
  id: id(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  specHash: text("spec_hash").notNull(),
  spec: jsonb("spec").notNull(),
  status: text("status").notNull().default("planning"),
  lastRunAt: tstz("last_run_at"),
  lastActiveAt: tstz("last_active_at").notNull().defaultNow(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Partagées entre tous les utilisateurs : aucune donnée d'étudiant. */
export const queryUnits = pgTable(
  "query_units",
  {
    key: text("key").primaryKey(),
    source: text("source").notNull(),
    params: jsonb("params").notNull(),
    status: text("status").notNull().default("idle"),
    leaseUntil: tstz("lease_until"),
    fetchedAt: tstz("fetched_at"),
    expiresAt: tstz("expires_at"),
    refreshStartedAt: tstz("refresh_started_at"),
    nextPage: integer("next_page"),
    cursor: text("cursor"),
    saturated: boolean("saturated").notNull().default(false),
    totalHits: integer("total_hits"),
    parentKey: text("parent_key"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("query_units_status_chk", sql`${t.status} in ('idle','running','done','partial','failed')`),
    index("query_units_expires_idx").on(t.expiresAt),
  ],
);

export const unitResults = pgTable(
  "unit_results",
  {
    unitKey: text("unit_key").notNull().references(() => queryUnits.key, { onDelete: "cascade" }),
    siret: text("siret").notNull(),
    rankInSource: integer("rank_in_source"),
    rawSignal: jsonb("raw_signal").notNull(),
    seenAt: tstz("seen_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.unitKey, t.siret] }), index("unit_results_siret_idx").on(t.siret)],
);

export const radarUnits = pgTable(
  "radar_units",
  {
    radarId: uuid("radar_id").notNull().references(() => radars.id, { onDelete: "cascade" }),
    unitKey: text("unit_key").notNull().references(() => queryUnits.key, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.radarId, t.unitKey] }), index("radar_units_unit_idx").on(t.unitKey)],
);

export const establishments = pgTable(
  "establishments",
  {
    siret: text("siret").primaryKey(),
    siren: text("siren").notNull().references(() => companies.siren, { onDelete: "cascade" }),
    name: text("name").notNull(),
    enseigne: text("enseigne"),
    naf: text("naf"),
    categorieJuridique: text("categorie_juridique"),
    headcountCode: text("headcount_code"),
    address: text("address"),
    postcode: text("postcode"),
    communeCode: text("commune_code"),
    city: text("city"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    closed: boolean("closed").notNull().default(false),
    lastSeenAt: tstz("last_seen_at").notNull().defaultNow(),
  },
  (t) => [check("establishments_siret_chk", sql`${t.siret} ~ '^[0-9]{14}$'`), index("establishments_siren_idx").on(t.siren)],
);

/** Établissements écartés (entrepreneur individuel, fermé, diffusion partielle) : SIRET haché seulement. */
export const excludedEstablishments = pgTable("excluded_establishments", {
  siretHash: text("siret_hash").primaryKey(),
  reason: text("reason").notNull(),
  checkedAt: tstz("checked_at").notNull().defaultNow(),
});

export const companySignals = pgTable(
  "company_signals",
  {
    siret: text("siret").notNull().references(() => establishments.siret, { onDelete: "cascade" }),
    source: text("source").notNull(),
    /** Code métier du signal ; '' pour Sirene. */
    code: text("code").notNull().default(""),
    hiringPotential: real("hiring_potential"),
    isLba: boolean("is_lba").notNull().default(false),
    fetchedAt: tstz("fetched_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.siret, t.source, t.code] })],
);

export const radarResults = pgTable(
  "radar_results",
  {
    radarId: uuid("radar_id").notNull().references(() => radars.id, { onDelete: "cascade" }),
    siret: text("siret").notNull().references(() => establishments.siret, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    breakdown: jsonb("breakdown").notNull(),
    scoreVersion: integer("score_version").notNull(),
    computedAt: tstz("computed_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.radarId, t.siret] }),
    check("radar_results_score_chk", sql`${t.score} between 0 and 100`),
    index("radar_results_score_idx").on(t.radarId, t.score.desc()),
  ],
);

/** Journal de ce qui a été montré. Unique par SIREN : une entreprise ne revient pas, même via une autre agence. */
export const exposures = pgTable(
  "exposures",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    siren: text("siren").notNull(),
    siret: text("siret").notNull(),
    day: date("day").notNull(),
    shownAt: tstz("shown_at").notNull().defaultNow(),
    action: text("action"),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.siren] }),
    index("exposures_user_day_idx").on(t.userId, t.day),
    index("exposures_siren_idx").on(t.siren, t.shownAt),
  ],
);

export const companyEnrichments = pgTable("company_enrichments", {
  siren: text("siren").primaryKey().references(() => companies.siren, { onDelete: "cascade" }),
  status: text("status").notNull(),
  updatedAt: updatedAt(),
});

export const companyAnalyses = pgTable(
  "company_analyses",
  {
    id: id(),
    siren: text("siren").notNull().references(() => companies.siren, { onDelete: "cascade" }),
    version: text("version").notNull(),
    summary: jsonb("summary"),
    model: text("model"),
    sourceUrls: text("source_urls").array().notNull(),
    contentHash: text("content_hash").notNull(),
    screenshotKey: text("screenshot_key"),
    lowConfidence: boolean("low_confidence").notNull().default(false),
    analyzedAt: tstz("analyzed_at").notNull().defaultNow(),
    expiresAt: tstz("expires_at").notNull(),
  },
  (t) => [unique("company_analyses_siren_version_uq").on(t.siren, t.version)],
);

/** Compteurs des appels payants. `period` : « 2026-12-24 » (jour) ou « 2026-12 » (mois). */
export const providerUsage = pgTable(
  "provider_usage",
  {
    provider: text("provider").notNull(),
    period: text("period").notNull(),
    used: integer("used").notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.provider, t.period] })],
);
