import { timestamp, uuid } from "drizzle-orm/pg-core";

/** Clé primaire uuid générée par la base (gen_random_uuid). */
export const id = () => uuid("id").primaryKey().defaultRandom();

/** Horodatage avec fuseau, rempli par la base. */
export const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** Mis à jour à la création, puis à chaque UPDATE passant par Drizzle. */
export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const tstz = (name: string) => timestamp(name, { withTimezone: true });
