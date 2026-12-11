import { check, date, index, integer, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tstz } from "./_helpers";
import { users } from "./users";

/** Recherches de contact consommées par un étudiant un jour donné (quota : 5 par jour). */
export const quotaUsage = pgTable(
  "quota_usage",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    lookups: integer("lookups").notNull().default(0),
    updatedAt: tstz("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.day] }),
    check("quota_usage_chk", sql`${t.lookups} >= 0`),
    index("quota_usage_day_idx").on(t.day),
  ],
);

/** Crédits consommés par fournisseur et par mois (budget global, ex. Hunter : 50/mois). */
export const providerCredits = pgTable(
  "provider_credits",
  {
    provider: text("provider").notNull(),
    /** Premier jour du mois (YYYY-MM-01). */
    month: date("month").notNull(),
    used: integer("used").notNull().default(0),
    updatedAt: tstz("updated_at").notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (t) => [primaryKey({ columns: [t.provider, t.month] }), check("provider_credits_chk", sql`${t.used} >= 0`)],
);

/**
 * Limite de débit par utilisateur : un compteur par action et par fenêtre de temps.
 * En base plutôt qu'en mémoire : sur Vercel chaque requête peut tomber sur une instance différente,
 * un compteur en mémoire ne limiterait rien. Aucune donnée personnelle (l'identifiant est interne).
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    windowStart: tstz("window_start").notNull(),
    hits: integer("hits").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.action, t.windowStart] }), index("rate_limits_window_idx").on(t.windowStart)],
);
