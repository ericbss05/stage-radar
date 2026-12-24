import { and, eq, gte, inArray, ne, sql } from "drizzle-orm";
import {
  applications, companies, companySignals, establishments, exposures, queryUnits, radarEntries, radarResults, radars, radarUnits, suppressionList, unitResults,
} from "@/db/schema";
import { days, DAILY_QUOTA, H3_MAX_RES, isLbaEnabled, POOL_LOW_DAYS } from "../config";
import { childCells, resolutionOf } from "../geo";
import { scoreCandidate, scoringContext, type Candidate } from "../score";
import { selectDaily, type Selectable } from "../selection";
import { searchSpecSchema } from "../spec";
import { chunks, type Db } from "../store/db";
import { ensureUnits } from "../store/units";
import { cellUnit, type UnitParams } from "../units";
import type { Source } from "../types";
import { staleJobs, type FetchJob } from "./discover";

export const parisDay = (now: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(now);

/** SIREN qu'on ne doit pas proposer : déjà montrés, contactés, ignorés ou opposés. */
async function excludedSirens(db: Db, userId: string): Promise<Set<string>> {
  const rows = [
    ...(await db.select({ s: exposures.siren }).from(exposures).where(eq(exposures.userId, userId))),
    ...(await db.select({ s: companies.siren }).from(applications).innerJoin(companies, eq(companies.id, applications.companyId)).where(eq(applications.userId, userId))),
    ...(await db.select({ s: companies.siren }).from(radarEntries).innerJoin(companies, eq(companies.id, radarEntries.companyId))
      .where(and(eq(radarEntries.userId, userId), eq(radarEntries.status, "ignored")))),
    ...(await db.select({ s: suppressionList.siren }).from(suppressionList).where(sql`${suppressionList.siren} is not null`)),
  ];
  return new Set(rows.map((r) => r.s as string));
}

/** Étape 5a : score de toutes les entreprises des unités du radar (gratuit, rejouable). */
export async function rankRadar(db: Db, radarId: string, now = new Date(), opts: { lbaEnabled?: boolean } = {}) {
  const [radar] = await db.select().from(radars).where(eq(radars.id, radarId));
  if (!radar) return null;
  const spec = searchSpecSchema.parse(radar.spec);
  const lbaEnabled = opts.lbaEnabled ?? isLbaEnabled();
  const ctx = scoringContext(spec, lbaEnabled);

  const linked = db.selectDistinct({ siret: unitResults.siret }).from(unitResults)
    .innerJoin(radarUnits, and(eq(radarUnits.unitKey, unitResults.unitKey), eq(radarUnits.radarId, radarId)))
    .innerJoin(queryUnits, and(eq(queryUnits.key, unitResults.unitKey), lbaEnabled ? undefined : ne(queryUnits.source, "lba")));
  const rows = await db.select().from(establishments).where(and(inArray(establishments.siret, linked), eq(establishments.closed, false)));
  const signals = await db.select().from(companySignals).where(inArray(companySignals.siret, linked));
  const bySiret = new Map<string, Candidate["signals"]>();
  for (const s of signals) {
    if (s.code !== "" && !spec.romes.includes(s.code)) continue; // signal d'un autre métier
    const list = bySiret.get(s.siret) ?? [];
    list.push({ source: s.source as Source, hiringPotential: s.hiringPotential });
    bySiret.set(s.siret, list);
  }

  const excluded = await excludedSirens(db, radar.userId);
  const results = rows.flatMap((e) => {
    if (excluded.has(e.siren)) return [];
    const scored = scoreCandidate({ ...e, signals: bySiret.get(e.siret) ?? [] }, ctx);
    return scored ? [{ radarId, siret: e.siret, score: scored.score, breakdown: scored.breakdown, scoreVersion: scored.version, computedAt: now }] : [];
  });
  await db.delete(radarResults).where(eq(radarResults.radarId, radarId));
  for (const part of chunks(results)) await db.insert(radarResults).values(part);
  await db.update(radars).set({ status: "ready" }).where(eq(radars.id, radarId));

  const eligible = new Set(results.map((r) => r.siret.slice(0, 9))).size;
  return { eligible, poolLow: eligible < DAILY_QUOTA * POOL_LOW_DAYS };
}

async function candidates(db: Db, radarId: string, now: Date): Promise<(Selectable & { siret: string })[]> {
  const rows = await db
    .select({ siret: establishments.siret, siren: establishments.siren, naf: establishments.naf, communeCode: establishments.communeCode, score: radarResults.score })
    .from(radarResults).innerJoin(establishments, eq(establishments.siret, radarResults.siret)).where(eq(radarResults.radarId, radarId));
  const crowd = await db
    .select({ siren: exposures.siren, n: sql<number>`count(*)::int` })
    .from(exposures).where(gte(exposures.shownAt, new Date(now.getTime() - days(7)))).groupBy(exposures.siren);
  const shown = new Map(crowd.map((c) => [c.siren, c.n]));
  return rows.map((r) => ({ ...r, shownThisWeek: shown.get(r.siren) ?? 0 }));
}

/** Aperçu de la prochaine sélection, sans rien enregistrer : sert à enrichir à l'avance. */
export async function previewSelection(db: Db, radarId: string, now = new Date()) {
  const [radar] = await db.select().from(radars).where(eq(radars.id, radarId));
  if (!radar) return [];
  return selectDaily(await candidates(db, radarId, now), { quota: DAILY_QUOTA, excludedSirens: await excludedSirens(db, radar.userId), seed: `${radar.userId}:${parisDay(now)}` });
}

/**
 * Étape 5b : la sélection du jour, à appeler quand elle est MONTRÉE. Chaque entreprise est enregistrée
 * dans `exposures` et ne reviendra plus. Rejouer le même jour renvoie la même liste.
 */
export async function getDailySelection(db: Db, radarId: string, now = new Date()): Promise<{ siret: string; siren: string }[]> {
  const [radar] = await db.select().from(radars).where(eq(radars.id, radarId));
  if (!radar) return [];
  await db.update(radars).set({ lastActiveAt: now }).where(eq(radars.id, radarId));
  const day = parisDay(now);
  const today = () => db.select({ siret: exposures.siret, siren: exposures.siren }).from(exposures).where(and(eq(exposures.userId, radar.userId), eq(exposures.day, day)));
  const already = await today();
  if (already.length) return already;
  const picked = await previewSelection(db, radarId, now);
  if (picked.length)
    await db.insert(exposures).values(picked.map((p) => ({ userId: radar.userId, siren: p.siren, siret: p.siret, day, shownAt: now }))).onConflictDoNothing();
  return today();
}

/** Réserve basse (§6.2) : page LBB suivante et subdivision des cellules La bonne alternance saturées. */
export async function expandRadar(db: Db, radarId: string, now = new Date(), opts: { lbaEnabled?: boolean } = {}): Promise<FetchJob[]> {
  const lbaEnabled = opts.lbaEnabled ?? isLbaEnabled();
  const rows = await db.select({ unit: queryUnits }).from(radarUnits).innerJoin(queryUnits, eq(queryUnits.key, radarUnits.unitKey))
    .where(and(eq(radarUnits.radarId, radarId), ne(queryUnits.status, "running")));
  const linked = new Set(rows.map((r) => r.unit.key));
  const jobs: FetchJob[] = [];
  const children = [];
  for (const { unit } of rows) {
    if (unit.source === "lbb" && unit.nextPage) jobs.push({ unitKey: unit.key, source: "lbb", page: unit.nextPage });
    const p = unit.params as UnitParams;
    if (lbaEnabled && unit.saturated && p.kind === "lba" && resolutionOf(p.cell) < H3_MAX_RES)
      for (const cell of childCells(p.cell)) {
        const child = cellUnit("lba", p.rome, cell, p.diplomaLevel, unit.key);
        if (!linked.has(child.key)) children.push(child);
      }
  }
  if (children.length) {
    await ensureUnits(db, children);
    await db.insert(radarUnits).values(children.map((c) => ({ radarId, unitKey: c.key }))).onConflictDoNothing();
    jobs.push(...(await staleJobs(db, children.map((c) => c.key), now, { lbaEnabled })));
  }
  return jobs;
}
