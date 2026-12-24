import { eq, inArray } from "drizzle-orm";
import { queryUnits, radars, radarUnits } from "@/db/schema";
import { isLbaEnabled, SIRENE_VERIFY_BATCH, TTL } from "../config";
import type { AddressGeocoder } from "../sources/ban-address";
import type { Lba } from "../sources/lba";
import type { Lbb } from "../sources/lbb";
import type { CompanySource } from "../sources/sirene";
import { buildSpec, specHash } from "../spec";
import { applySignals, saveSireneRecords, excludeSirets } from "../store/companies";
import { chunks, type Db } from "../store/db";
import { loadProfile } from "../store/profile";
import { claimUnit, completeUnit, ensureUnits, isStale, releaseUnit, saveCursor, saveUnitResults, type Continuation } from "../store/units";
import { makeUnit, planUnits, type Unit, type UnitParams } from "../units";
import type { Source } from "../types";

/** Une « tâche » = un appel d'API au plus : le throttle par source s'applique donc bien à chaque appel. */
export type FetchJob = Continuation & { unitKey: string; source: Source; sirets?: string[] };

export function verifyJobs(sirets: readonly string[]): FetchJob[] {
  return chunks([...sirets].sort(), SIRENE_VERIFY_BATCH).map((part) => ({
    unitKey: `verify:${makeUnit("sirene", { kind: "verify", sirets: part }).key}`, source: "sirene" as const, sirets: part,
  }));
}

/** Étape 1 : profil → spécification → unités ; ne demande que les unités absentes ou périmées. */
export async function planRadar(db: Db, userId: string, now = new Date(), opts: { lbaEnabled?: boolean } = {}) {
  const profile = await loadProfile(db, userId);
  if (!profile) return null;
  const spec = buildSpec(profile);
  const hash = specHash(spec);
  const [radar] = await db
    .insert(radars)
    .values({ userId, spec, specHash: hash, status: "planning", lastRunAt: now, lastActiveAt: now })
    .onConflictDoUpdate({ target: radars.userId, set: { spec, specHash: hash, lastRunAt: now, lastActiveAt: now, updatedAt: now } })
    .returning({ id: radars.id });

  const units = planUnits(spec, opts);
  await ensureUnits(db, units);
  await db.delete(radarUnits).where(eq(radarUnits.radarId, radar.id));
  for (const part of chunks(units)) await db.insert(radarUnits).values(part.map((u) => ({ radarId: radar.id, unitKey: u.key }))).onConflictDoNothing();
  return { radarId: radar.id, specHash: hash, units: units.length, jobs: await staleJobs(db, units.map((u) => u.key), now, opts) };
}

export async function staleJobs(db: Db, keys: readonly string[], now: Date, opts: { lbaEnabled?: boolean } = {}): Promise<FetchJob[]> {
  const lbaEnabled = opts.lbaEnabled ?? isLbaEnabled();
  const jobs: FetchJob[] = [];
  for (const part of chunks(keys)) {
    const rows = await db.select().from(queryUnits).where(inArray(queryUnits.key, part));
    for (const u of rows)
      if (isStale(u, now) && (u.source !== "lba" || lbaEnabled)) jobs.push({ unitKey: u.key, source: u.source as Source });
  }
  return jobs;
}

export type Sources = { sirene: CompanySource; lbb: Lbb; lba: Lba; geocode?: AddressGeocoder };
export type FetchOutcome = { skipped: boolean; next: FetchJob[]; fetched: string | null };

export async function fetchUnit(db: Db, sources: Sources, job: FetchJob, now = new Date()): Promise<FetchOutcome> {
  if (job.sirets) {
    const records = await sources.sirene.lookup(job.sirets);
    await saveSireneRecords(db, records, now, sources.geocode);
    const found = new Set(records.map((r) => r.siret));
    await excludeSirets(db, job.sirets.filter((s) => !found.has(s)).map((siret) => ({ siret, reason: "not_found" as const })), now);
    return { skipped: false, next: [], fetched: null };
  }
  const unit = await claimUnit(db, job.unitKey, now, job);
  if (!unit) return { skipped: true, next: [], fetched: null };
  const params = unit.params as UnitParams;
  try {
    if (params.kind === "sirene") {
      const page = await sources.sirene.searchPage({ ...params, cursor: job.cursor });
      await saveUnitResults(db, unit.key, page.records.map((r) => ({ siret: r.siret, source: "sirene" as const })), now);
      await saveSireneRecords(db, page.records, now, sources.geocode);
      if (page.nextCursor) {
        await saveCursor(db, unit.key, page.nextCursor, page.total, now);
        return { skipped: false, next: [{ unitKey: unit.key, source: "sirene", cursor: page.nextCursor }], fetched: unit.key };
      }
      await completeUnit(db, unit, now, page.total === 0 ? TTL.sireneEmpty : TTL.sirene, { totalHits: page.total, dropStale: page.total > 0 }); // une réponse vide n'efface pas l'ancien
      return { skipped: false, next: [], fetched: unit.key };
    }
    if (params.kind === "lbb") {
      const page = await sources.lbb.search({ ...params, page: job.page ?? 1 });
      await saveUnitResults(db, unit.key, page.signals, now);
      const unknown = await applySignals(db, page.signals, now);
      // Pagination paresseuse : la page suivante est seulement mémorisée. Une page suivante ne repousse pas l'expiration.
      const ttl = job.page && unit.expiresAt ? Math.max(0, unit.expiresAt.getTime() - now.getTime()) : TTL.lbb;
      await completeUnit(db, unit, now, ttl, { totalHits: page.hits, nextPage: page.nextPage, dropStale: !job.page });
      return { skipped: false, next: verifyJobs(unknown), fetched: unit.key };
    }
    if (params.kind === "lba") {
      const res = await sources.lba.search(params);
      await saveUnitResults(db, unit.key, res.signals, now);
      const unknown = await applySignals(db, res.signals, now);
      await completeUnit(db, unit, now, TTL.lba, { saturated: res.saturated, totalHits: res.total, dropStale: true });
      return { skipped: false, next: verifyJobs(unknown), fetched: unit.key };
    }
    throw new Error("Unité inconnue.");
  } catch (e) {
    await releaseUnit(db, unit.key);
    if (job.cursor || job.page) await db.update(queryUnits).set({ status: "partial" }).where(eq(queryUnits.key, unit.key));
    throw e;
  }
}

export type { Unit };
