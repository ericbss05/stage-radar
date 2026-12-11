import { check, index, integer, pgTable, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id, tstz, updatedAt } from "./_helpers";
import { cacheOutcome, contactKind, jobFamily, lookupState, verificationStatus } from "./enums";
import { radarEntries } from "./radar";

/**
 * Demande de contact d'un étudiant pour une entreprise gardée. Ne contient AUCUNE donnée
 * de décideur : seulement l'état et l'intitulé du poste affichable (« Dirigeant·e »).
 */
export const contactLookups = pgTable(
  "contact_lookups",
  {
    id: id(),
    radarEntryId: uuid("radar_entry_id").notNull().references(() => radarEntries.id, { onDelete: "cascade" }),
    family: jobFamily("family").notNull(),
    state: lookupState("state").notNull().default("pending"),
    contactKind: contactKind("contact_kind"),
    roleLabel: text("role_label"),
    provider: text("provider"),
    creditsUsed: integer("credits_used").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("contact_lookups_entry_family_uq").on(t.radarEntryId, t.family),
    check("contact_lookups_credits_chk", sql`${t.creditsUsed} >= 0`),
    index("contact_lookups_state_idx").on(t.state),
  ],
);

/**
 * Cache partagé SIREN × famille de poste. Email et prénom sont chiffrés (AES-256-GCM, lib/crypto.ts).
 * À ne lire que côté serveur, via db/queries/contacts.ts ; jamais renvoyé à l'interface.
 * Pas de clé étrangère vers companies : le cache a sa propre durée de vie (`expires_at`), purgée par un job.
 */
export const contactsCache = pgTable(
  "contacts_cache",
  {
    id: id(),
    siren: text("siren").notNull(),
    family: jobFamily("family").notNull(),
    outcome: cacheOutcome("outcome").notNull(),
    contactKind: contactKind("contact_kind"),
    roleLabel: text("role_label"),
    emailEnc: text("email_enc"),
    firstNameEnc: text("first_name_enc"),
    verification: verificationStatus("verification"),
    foundAt: tstz("found_at").notNull().defaultNow(),
    /** 30 jours si non utilisé ; 6 mois si utilisé sans réponse (calculé par l'application). */
    expiresAt: tstz("expires_at").notNull(),
    lastUsedAt: tstz("last_used_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique("contacts_cache_siren_family_uq").on(t.siren, t.family),
    check("contacts_cache_found_chk", sql`${t.outcome} <> 'found' or ${t.emailEnc} is not null`),
    index("contacts_cache_expires_idx").on(t.expiresAt),
  ],
);
