import { index, jsonb, pgTable, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id } from "./_helpers";
import { auditEventType } from "./enums";
import { users } from "./users";

/**
 * Journal des événements sensibles. `user_id` passe à NULL quand le compte est supprimé :
 * on garde la preuve de l'événement sans pouvoir remonter à la personne.
 * `metadata` ne doit JAMAIS contenir de donnée personnelle (ni email, ni nom).
 */
export const auditEvents = pgTable(
  "audit_events",
  {
    id: id(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    type: auditEventType("type").notNull(),
    metadata: jsonb("metadata").notNull().default(sql`'{}'::jsonb`),
    createdAt: createdAt(),
  },
  (t) => [index("audit_events_user_idx").on(t.userId), index("audit_events_type_date_idx").on(t.type, t.createdAt)],
);
