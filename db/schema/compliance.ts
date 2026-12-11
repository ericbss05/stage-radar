import { check, index, pgTable, text } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id } from "./_helpers";
import { suppressionReason } from "./enums";

/**
 * Liste d'opposition : décideur (hash HMAC de l'email, jamais l'email) et/ou entreprise (SIREN).
 * Toute recherche de contact et tout envoi doivent la consulter (db/queries/suppression.ts).
 */
export const suppressionList = pgTable(
  "suppression_list",
  {
    id: id(),
    emailHash: text("email_hash"),
    siren: text("siren"),
    reason: suppressionReason("reason").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check("suppression_target_chk", sql`${t.emailHash} is not null or ${t.siren} is not null`),
    index("suppression_email_hash_idx").on(t.emailHash),
    index("suppression_siren_idx").on(t.siren),
  ],
);
