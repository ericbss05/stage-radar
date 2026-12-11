import { boolean, pgTable, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_helpers";
import { users } from "./users";

export const permissions = pgTable("permissions", {
  id: id(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  sendApplications: boolean("send_applications").notNull().default(false),
  attachCv: boolean("attach_cv").notNull().default(false),
  nightlyRefresh: boolean("nightly_refresh").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
