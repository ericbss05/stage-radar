import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cached: ReturnType<typeof create> | undefined;

function create() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL est manquante (voir .env.example).");
  return drizzle(neon(url), { schema });
}

/** Connexion paresseuse : le build n'a pas besoin de la base. */
export function getDb() {
  return (cached ??= create());
}
