import type { PgDatabase } from "drizzle-orm/pg-core";

/** Commun au pilote neon-http (production) et PGlite (tests) : aucune transaction interactive. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = PgDatabase<any, any, any>;

export const chunks = <T>(a: readonly T[], n = 500): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n));
