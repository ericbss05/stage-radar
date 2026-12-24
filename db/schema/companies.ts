import { boolean, check, doublePrecision, index, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id, tstz, updatedAt } from "./_helpers";
import { siteStatus } from "./enums";

/** Entreprises (données publiques uniquement), une ligne par SIREN. Partagées entre utilisateurs. */
export const companies = pgTable(
  "companies",
  {
    id: id(),
    siren: text("siren").notNull().unique(),
    name: text("name").notNull(),
    city: text("city"),
    nafCode: text("naf_code"),
    nafLabel: text("naf_label"),
    /** Tranche d'effectif telle que publiée (ex. « 10 à 19 salariés »). */
    headcountBand: text("headcount_band"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    isSmall: boolean("is_small").notNull().default(false),
    /** Signal France Travail : l'entreprise a des offres ou des recrutements récents. */
    hasFtSignal: boolean("has_ft_signal").notNull().default(false),
    source: text("source").notNull(),
    fetchedAt: tstz("fetched_at").notNull().defaultNow(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("companies_siren_chk", sql`${t.siren} ~ '^[0-9]{9}$'`),
    index("companies_naf_idx").on(t.nafCode),
    index("companies_fetched_idx").on(t.fetchedAt),
  ],
);

/** Site web de l'entreprise (une résolution par SIREN). */
export const companySites = pgTable(
  "company_sites",
  {
    id: id(),
    siren: text("siren").notNull().unique().references(() => companies.siren, { onDelete: "cascade" }),
    url: text("url"),
    status: siteStatus("status").notNull(),
    resolvedAt: tstz("resolved_at").notNull().defaultNow(),
    /** Moteur : méthode (cache, lba, firecrawl, google_places) et preuve de la vérification. */
    method: text("method"),
    evidence: jsonb("evidence"),
    /** Seule donnée Google conservée durablement. */
    placeId: text("place_id"),
    expiresAt: tstz("expires_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("company_sites_url_chk", sql`${t.status} <> 'found' or ${t.url} is not null`),
    index("company_sites_status_idx").on(t.status),
  ],
);

