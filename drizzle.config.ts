import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// drizzle-kit ne lit pas .env.local tout seul (c'est Next.js qui le fait) : on le charge ici, puis .env.
config({ path: ".env.local" });
config({ path: ".env" });

// Pour les migrations, utilise l'adresse de connexion DIRECTE de Neon (sans « -pooler »).
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL_UNPOOLED (ou DATABASE_URL) est introuvable : vérifie ton fichier .env.local.");
}

export default defineConfig({
  schema: "./db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
});