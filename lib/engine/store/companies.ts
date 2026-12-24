import { and, eq, gte, inArray, ne, or, sql } from "drizzle-orm";
import { companies, companySignals, establishments, excludedEstablishments, unitResults } from "@/db/schema";
import { days, isLbaEnabled } from "../config";
import { exclusionReason, HEADCOUNT_LABEL, mergeEstablishment, sizeBand, type ExclusionReason } from "../merge";
import type { AddressGeocoder } from "../sources/ban-address";
import { sha256 } from "../spec";
import type { SireneRecord, SourceSignal } from "../types";
import { chunks, type Db } from "./db";

export async function signalsFor(db: Db, sirets: readonly string[]): Promise<SourceSignal[]> {
  const out: SourceSignal[] = [];
  for (const part of chunks(sirets)) {
    const rows = await db.select({ raw: unitResults.rawSignal }).from(unitResults).where(inArray(unitResults.siret, part));
    out.push(...rows.map((r) => r.raw as SourceSignal));
  }
  // Source coupée : ce qu'elle a déjà fourni n'est plus réutilisé non plus.
  return isLbaEnabled() ? out : out.filter((s) => s.source !== "lba");
}

async function saveSignals(db: Db, signals: readonly SourceSignal[], now: Date) {
  const rows = [...new Map(signals.map((s) => [`${s.siret}|${s.source}|${s.rome ?? ""}`, s])).values()];
  for (const part of chunks(rows))
    await db
      .insert(companySignals)
      .values(part.map((s) => ({ siret: s.siret, source: s.source, code: s.rome ?? "", hiringPotential: s.hiringPotential ?? null, isLba: s.source === "lba", fetchedAt: now })))
      .onConflictDoUpdate({
        target: [companySignals.siret, companySignals.source, companySignals.code],
        set: { hiringPotential: sql`excluded.hiring_potential`, fetchedAt: now },
      });
}

/** Écarte des établissements : leurs données disparaissent, seul un SIRET haché reste pour ne pas les revérifier. */
export async function excludeSirets(db: Db, items: readonly { siret: string; reason: ExclusionReason }[], now: Date) {
  for (const part of chunks(items)) {
    const sirets = part.map((i) => i.siret);
    await db.delete(unitResults).where(inArray(unitResults.siret, sirets));
    // « not_found » est un doute, pas un verdict : la fiche éventuellement lue par une recherche Sirene reste.
    const certain = part.filter((i) => i.reason !== "not_found").map((i) => i.siret);
    if (certain.length) await db.delete(establishments).where(inArray(establishments.siret, certain));
    await db
      .insert(excludedEstablishments)
      .values(part.map((i) => ({ siretHash: sha256(i.siret), reason: i.reason, checkedAt: now })))
      .onConflictDoUpdate({ target: excludedEstablishments.siretHash, set: { reason: sql`excluded.reason`, checkedAt: now } });
  }
}

/** Fiches Sirene → exclusions, fusion avec les signaux connus, écriture. */
export async function saveSireneRecords(db: Db, records: readonly SireneRecord[], now: Date, geocode?: AddressGeocoder) {
  const unique = [...new Map(records.map((r) => [r.siret, r])).values()];
  const excluded = unique.flatMap((r) => {
    const reason = exclusionReason(r);
    return reason ? [{ siret: r.siret, reason }] : [];
  });
  await excludeSirets(db, excluded, now);
  const gone = new Set(excluded.map((e) => e.siret));
  const kept = unique.filter((r) => !gone.has(r.siret));
  if (!kept.length) return;
  for (const part of chunks(kept))
    await db.delete(excludedEstablishments).where(inArray(excludedEstablishments.siretHash, part.map((r) => sha256(r.siret))));

  const signals = await signalsFor(db, kept.map((r) => r.siret));
  const merged = [];
  for (const record of kept) {
    const m = mergeEstablishment(record, signals);
    if (m.lat == null && geocode) Object.assign(m, (await geocode(m)) ?? {});
    merged.push(m);
  }

  for (const part of chunks([...new Map(merged.map((m) => [m.siren, m])).values()]))
    await db
      .insert(companies)
      .values(part.map((m) => ({
        siren: m.siren, name: m.name, city: m.city, nafCode: m.naf, lat: m.lat, lng: m.lng,
        headcountBand: m.headcountCode ? (HEADCOUNT_LABEL[m.headcountCode] ?? null) : null,
        isSmall: sizeBand(m.headcountCode) === "tpe", source: "sirene", fetchedAt: now,
      })))
      .onConflictDoUpdate({ target: companies.siren, set: { name: sql`excluded.name`, fetchedAt: now, updatedAt: now } });

  for (const part of chunks(merged))
    await db
      .insert(establishments)
      .values(part.map((m) => ({ ...m, closed: false, lastSeenAt: now })))
      .onConflictDoUpdate({
        target: establishments.siret,
        set: {
          name: sql`excluded.name`, enseigne: sql`excluded.enseigne`, naf: sql`excluded.naf`, headcountCode: sql`excluded.headcount_code`,
          lat: sql`excluded.lat`, lng: sql`excluded.lng`, address: sql`excluded.address`, lastSeenAt: now, closed: false,
        },
      });

  const known = new Set(merged.map((m) => m.siret));
  await saveSignals(db, [...signals.filter((s) => known.has(s.siret)), ...merged.map((m) => ({ siret: m.siret, source: "sirene" as const }))], now);
}

/** Après une réponse LBA/LBB : applique les signaux aux fiches connues, renvoie les SIRET à vérifier. */
export async function applySignals(db: Db, signals: readonly SourceSignal[], now: Date): Promise<string[]> {
  const sirets = [...new Set(signals.map((s) => s.siret))];
  const known = new Set<string>(), excluded = new Set<string>();
  for (const part of chunks(sirets)) {
    for (const r of await db.select({ s: establishments.siret }).from(establishments).where(inArray(establishments.siret, part))) known.add(r.s);
    const hashes = new Map(part.map((s) => [sha256(s), s]));
    // Un SIRET « introuvable » est revérifié après 30 jours, les autres motifs après 180 jours.
    const stillExcluded = or(
      and(eq(excludedEstablishments.reason, "not_found"), gte(excludedEstablishments.checkedAt, new Date(now.getTime() - days(30)))),
      and(ne(excludedEstablishments.reason, "not_found"), gte(excludedEstablishments.checkedAt, new Date(now.getTime() - days(180)))),
    );
    for (const r of await db.select({ h: excludedEstablishments.siretHash }).from(excludedEstablishments).where(and(inArray(excludedEstablishments.siretHash, [...hashes.keys()]), stillExcluded)))
      excluded.add(hashes.get(r.h)!);
  }
  if (excluded.size) await db.delete(unitResults).where(inArray(unitResults.siret, [...excluded]));
  await saveSignals(db, signals.filter((s) => known.has(s.siret)), now);
  for (const s of signals)
    if (known.has(s.siret) && s.lat != null && s.lng != null) await db.update(establishments).set({ lat: s.lat, lng: s.lng }).where(eq(establishments.siret, s.siret));
  return sirets.filter((s) => !known.has(s) && !excluded.has(s));
}
