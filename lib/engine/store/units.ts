import { and, eq, isNull, lt, ne, or, sql } from "drizzle-orm";
import { queryUnits, unitResults } from "@/db/schema";
import { LEASE_MS } from "../config";
import type { Unit } from "../units";
import type { SourceSignal } from "../types";
import { chunks, type Db } from "./db";

export type UnitRow = typeof queryUnits.$inferSelect;
export type Continuation = { page?: number; cursor?: string };

export async function ensureUnits(db: Db, units: readonly Unit[]) {
  for (const part of chunks(units))
    await db.insert(queryUnits).values(part.map((u) => ({ key: u.key, source: u.source, params: u.params, parentKey: u.parentKey ?? null }))).onConflictDoNothing();
}

export const isStale = (u: Pick<UnitRow, "expiresAt">, now: Date) => !u.expiresAt || u.expiresAt <= now;

/**
 * Prend le bail sur une unité (« single-flight »). Renvoie null si elle est fraîche ou déjà en cours.
 * `cont` : page ou curseur suivant d'une lecture déjà commencée.
 */
export async function claimUnit(db: Db, key: string, now: Date, cont: Continuation = {}): Promise<UnitRow | null> {
  const free = or(isNull(queryUnits.leaseUntil), lt(queryUnits.leaseUntil, now));
  const condition = cont.cursor
    ? and(eq(queryUnits.cursor, cont.cursor), or(ne(queryUnits.status, "running"), free))
    : cont.page
      ? and(eq(queryUnits.nextPage, cont.page), or(ne(queryUnits.status, "running"), free))
      : and(or(isNull(queryUnits.expiresAt), lt(queryUnits.expiresAt, now)), free);
  const [row] = await db
    .update(queryUnits)
    .set({
      status: "running",
      leaseUntil: new Date(now.getTime() + LEASE_MS),
      ...(cont.cursor || cont.page ? {} : { refreshStartedAt: now, cursor: null, nextPage: null }),
    })
    .where(and(eq(queryUnits.key, key), condition))
    .returning();
  return row ?? null;
}

/** Libère le bail après un échec : la reprise (Inngest) peut reprendre tout de suite. */
export async function releaseUnit(db: Db, key: string) {
  await db.update(queryUnits).set({ status: "failed", leaseUntil: null }).where(eq(queryUnits.key, key));
}

/** Enregistre les résultats bruts (SIRET + signal). La vérification Sirene vient ensuite. */
export async function saveUnitResults(db: Db, unitKey: string, signals: readonly SourceSignal[], now: Date) {
  const unique = [...new Map(signals.map((s) => [s.siret, s])).values()];
  for (const part of chunks(unique))
    await db
      .insert(unitResults)
      .values(part.map((s) => ({ unitKey, siret: s.siret, rankInSource: s.rank ?? null, rawSignal: s, seenAt: now })))
      .onConflictDoUpdate({
        target: [unitResults.unitKey, unitResults.siret],
        set: { rankInSource: sql`excluded.rank_in_source`, rawSignal: sql`excluded.raw_signal`, seenAt: now },
      });
}

/** Lecture terminée (ou première page lue). Les résultats non revus depuis le début du rafraîchissement partent. */
export async function completeUnit(db: Db, unit: UnitRow, now: Date, ttlMs: number, extra: { saturated?: boolean; totalHits?: number; nextPage?: number | null; dropStale?: boolean }) {
  if (extra.dropStale && unit.refreshStartedAt)
    await db.delete(unitResults).where(and(eq(unitResults.unitKey, unit.key), lt(unitResults.seenAt, unit.refreshStartedAt)));
  await db
    .update(queryUnits)
    .set({
      status: "done", leaseUntil: null, cursor: null, fetchedAt: now,
      expiresAt: new Date(now.getTime() + ttlMs),
      saturated: extra.saturated ?? false, totalHits: extra.totalHits ?? null, nextPage: extra.nextPage ?? null,
    })
    .where(eq(queryUnits.key, unit.key));
}

export async function saveCursor(db: Db, key: string, cursor: string, totalHits: number, now: Date) {
  await db.update(queryUnits).set({ status: "partial", cursor, totalHits, leaseUntil: new Date(now.getTime() + LEASE_MS) }).where(eq(queryUnits.key, key));
}
