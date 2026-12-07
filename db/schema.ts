import { index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const searchKind = pgEnum("search_kind", ["both", "stage", "alt"]);

/** Liste d'attente : un email = une ligne. */
export const waitlist = pgTable(
  "waitlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Toujours en minuscules (voir lib/validation.ts). */
    email: text("email").notNull().unique(),
    kind: searchKind("kind").notNull().default("both"),
    /** Où l'inscription a eu lieu : « hero » ou « footer ». */
    source: text("source").notNull().default("footer"),
    /** Preuve du consentement (RGPD) : date + texte exact affiché. */
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull().defaultNow(),
    consentText: text("consent_text").notNull(),
    /** Jeton du lien de désinscription (à mettre dans les emails). */
    unsubscribeToken: uuid("unsubscribe_token").notNull().defaultRandom().unique(),
    /** IP hachée (SHA-256 + sel), jamais l'IP en clair : sert à limiter les abus. */
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("waitlist_ip_created_idx").on(t.ipHash, t.createdAt)],
);

export type WaitlistRow = typeof waitlist.$inferSelect;
