import { asc, eq } from "drizzle-orm";
import { searchLocations, searchProfileJobs, searchProfiles } from "@/db/schema";
import type { ProfileInput } from "../spec";
import type { Db } from "./db";

/** Critères enregistrés par l'onboarding → entrée de la spécification. Null si incomplet. */
export async function loadProfile(db: Db, userId: string): Promise<ProfileInput | null> {
  const [p] = await db.select().from(searchProfiles).where(eq(searchProfiles.userId, userId));
  if (!p) return null;
  const jobs = await db.select().from(searchProfileJobs).where(eq(searchProfileJobs.searchProfileId, p.id)).orderBy(asc(searchProfileJobs.position));
  const locations = await db.select().from(searchLocations).where(eq(searchLocations.searchProfileId, p.id)).orderBy(asc(searchLocations.position));
  if (!jobs.length || !locations.length) return null;
  return { contract: p.kind, postes: jobs.map((j) => j.jobRef), sectors: p.sectors, locations };
}
