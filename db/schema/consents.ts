import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_helpers";
import { consentType } from "./enums";
import { users } from "./users";

/** Historique des consentements : une ligne par décision, jamais écrasée. Aucune IP stockée. */
export const consents = pgTable(
  "consents",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: consentType("type").notNull(),
    granted: boolean("granted").notNull(),
    /** Version du texte affiché au moment de la décision. */
    textVersion: text("text_version").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("consents_user_type_idx").on(t.userId, t.type, t.createdAt)],
);

