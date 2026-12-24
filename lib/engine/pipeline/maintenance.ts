import { and, eq, gte, inArray, isNotNull, lt, notExists, sql } from "drizzle-orm";
import { companyAnalyses, companyEnrichments, companySites, queryUnits, radars, radarUnits } from "@/db/schema";
import { ACTIVE_RADAR_DAYS, days, GOOGLE_DATA_TTL_DAYS } from "../config";
import type { ScreenshotStorage } from "../enrich/storage";
import type { Db } from "../store/db";
import { staleJobs } from "./discover";

/** Cron de nuit : unités périmées des radars consultés depuis moins de 14 jours, et radars à reclasser. */
export async function refreshActive(db: Db, now = new Date(), opts: { lbaEnabled?: boolean } = {}) {
  const active = await db.select({ id: radars.id }).from(radars).where(gte(radars.lastActiveAt, new Date(now.getTime() - days(ACTIVE_RADAR_DAYS))));
  if (!active.length) return { jobs: [], radarIds: [] as string[] };
  const keys = await db.selectDistinct({ key: radarUnits.unitKey }).from(radarUnits).where(inArray(radarUnits.radarId, active.map((r) => r.id)));
  return { jobs: await staleJobs(db, keys.map((k) => k.key), now, opts), radarIds: active.map((r) => r.id) };
}

/**
 * Données Google hors place_id : effacées au plus tard GOOGLE_DATA_TTL_DAYS jours après leur obtention.
 * La purge tourne une fois par nuit : on anticipe d'un jour pour ne jamais dépasser.
 */
export async function purgeGoogleData(db: Db, now = new Date()) {
  const cutoff = new Date(now.getTime() - days(GOOGLE_DATA_TTL_DAYS - 1));
  const expired = await db.select({ siren: companySites.siren }).from(companySites)
    .where(and(eq(companySites.method, "google_places"), isNotNull(companySites.url), lt(companySites.resolvedAt, cutoff)));
  if (!expired.length) return 0;
  const sirens = expired.map((e) => e.siren);
  await db.update(companySites).set({ url: null, evidence: null, status: "not_found", expiresAt: now }).where(inArray(companySites.siren, sirens));
  // Les adresses lues dérivent de l'URL fournie par Google.
  await db.update(companyAnalyses).set({ sourceUrls: sql`'{}'::text[]`, summary: sql`${companyAnalyses.summary} - 'page_carrieres'` }).where(inArray(companyAnalyses.siren, sirens));
  await db.delete(companyEnrichments).where(inArray(companyEnrichments.siren, sirens));
  return sirens.length;
}

export async function purge(db: Db, storage: ScreenshotStorage | null, now = new Date()) {
  const google = await purgeGoogleData(db, now);
  // Captures expirées depuis 30 jours (non rafraîchies : plus personne ne les regarde).
  const old = await db.select({ id: companyAnalyses.id, key: companyAnalyses.screenshotKey }).from(companyAnalyses)
    .where(and(isNotNull(companyAnalyses.screenshotKey), lt(companyAnalyses.expiresAt, new Date(now.getTime() - days(30)))));
  let screenshots = 0;
  if (storage)
    for (const a of old) {
      await storage.delete(a.key!);
      await db.update(companyAnalyses).set({ screenshotKey: null }).where(eq(companyAnalyses.id, a.id));
      screenshots++;
    }
  // Unités abandonnées : aucun radar et périmées depuis 90 jours (les résultats partent en cascade).
  const units = await db.delete(queryUnits)
    .where(and(lt(queryUnits.expiresAt, new Date(now.getTime() - days(90))), notExists(db.select({ k: radarUnits.unitKey }).from(radarUnits).where(eq(radarUnits.unitKey, queryUnits.key)))))
    .returning({ key: queryUnits.key });
  return { google, screenshots, units: units.length };
}
