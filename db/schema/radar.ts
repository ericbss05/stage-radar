import { boolean, check, index, pgTable, real, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id, tstz, updatedAt } from "./_helpers";
import { companies } from "./companies";
import { radarStatus } from "./enums";
import { users } from "./users";

/**
 * Entreprise proposée à un étudiant, avec son score explicable.
 * Chaque composante va de 0 à 1 ; `reasons` est produit par des règles (pas par une IA libre).
 */
export const radarEntries = pgTable(
  "radar_entries",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    scoreSignal: real("score_signal").notNull(),
    scoreFit: real("score_fit").notNull(),
    scoreSize: real("score_size").notNull(),
    scoreProximity: real("score_proximity").notNull(),
    score: real("score").notNull(),
    reasons: text("reasons").array().notNull().default(sql`'{}'::text[]`),
    status: radarStatus("status").notNull().default("new"),
    decidedAt: tstz("decided_at"),
    isFresh: boolean("is_fresh").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("radar_entries_user_company_uq").on(t.userId, t.companyId),
    check(
      "radar_entries_scores_chk",
      sql`${t.scoreSignal} between 0 and 1 and ${t.scoreFit} between 0 and 1 and ${t.scoreSize} between 0 and 1 and ${t.scoreProximity} between 0 and 1 and ${t.score} between 0 and 1`,
    ),
    index("radar_entries_user_status_score_idx").on(t.userId, t.status, t.score.desc()),
    index("radar_entries_company_idx").on(t.companyId),
  ],
);
