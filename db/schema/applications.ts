import { boolean, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, tstz, updatedAt } from "./_helpers";
import { companies } from "./companies";
import { sendStatus } from "./enums";
import { users } from "./users";

/** Candidature envoyée (ou en cours d'envoi). Ne contient aucune donnée de décideur. */
export const applications = pgTable(
  "applications",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    cvAttached: boolean("cv_attached").notNull().default(false),
    status: sendStatus("status").notNull().default("queued"),
    providerMessageId: text("provider_message_id"),
    sentAt: tstz("sent_at"),
    repliedAt: tstz("replied_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("applications_user_status_idx").on(t.userId, t.status),
    index("applications_company_idx").on(t.companyId),
    index("applications_provider_msg_idx").on(t.providerMessageId),
  ],
);
