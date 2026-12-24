import { SCORE_VERSION } from "./config";
import { distanceKm } from "./geo";
import { sizeBand } from "./merge";
import { probableNaf2008, sectorNaf2008, toNaf2025 } from "./referential/naf";
import type { SearchSpec } from "./spec";
import type { SizeBand, Source } from "./types";

export const WEIGHTS = { signal: 0.35, sector: 0.25, distance: 0.2, size: 0.1, concordance: 0.1 } as const;

export type Candidate = {
  siret: string; siren: string; naf: string | null; headcountCode: string | null; communeCode: string | null;
  lat: number | null; lng: number | null;
  signals: { source: Source; hiringPotential?: number | null }[];
};
export type Breakdown = Record<keyof typeof WEIGHTS, number> & { distanceKm: number };
export type Scored = { score: number; breakdown: Breakdown; version: number };

const BANDS: SizeBand[] = ["tpe", "pme", "eti", "ge"];

export function scoringContext(spec: SearchSpec, lbaEnabled: boolean) {
  return {
    spec,
    lbaEnabled,
    sectorNaf: new Set(toNaf2025(sectorNaf2008(spec.sectors))),
    probableNaf: new Set(toNaf2025(probableNaf2008(spec.romes))),
  };
}

/** Fonction pure et versionnée (§8.1). Renvoie null hors de toutes les zones (filtre dur). */
export function scoreCandidate(c: Candidate, ctx: ReturnType<typeof scoringContext>): Scored | null {
  if (c.lat == null || c.lng == null) return null;
  const at = { lat: c.lat, lng: c.lng };
  let distance = 0, km = Infinity;
  for (const z of ctx.spec.zones) {
    const d = distanceKm(z, at);
    if (d > z.radiusKm) continue;
    distance = Math.max(distance, Math.exp(-d / (z.radiusKm / 2)));
    km = Math.min(km, d);
  }
  if (km === Infinity) return null;

  const signals = c.signals.filter((s) => s.source !== "lba" || ctx.lbaEnabled);
  const signal = Math.max(
    0.2,
    ...signals.map((s) => (s.source === "lbb" ? (s.hiringPotential ?? 0) / 100 : s.source === "lba" ? (ctx.spec.contract === "alternance" ? 0.8 : 0.4) : 0.2)),
  );
  const sector = c.naf && ctx.sectorNaf.has(c.naf) ? 1 : c.naf && ctx.probableNaf.has(c.naf) ? 0.6 : 0.3;
  const band = sizeBand(c.headcountCode);
  const wanted = ctx.spec.sizes;
  const size = !band ? 0.7 : !wanted?.length || wanted.includes(band) ? 1
    : wanted.some((w) => Math.abs(BANDS.indexOf(w) - BANDS.indexOf(band)) === 1) ? 0.5 : 0;
  const concordance = new Set(signals.map((s) => s.source)).size > 1 ? 1 : 0;

  const parts = { signal, sector, distance, size, concordance };
  const total = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((sum, k) => sum + WEIGHTS[k] * parts[k], 0);
  return { score: Math.round(total * 100), breakdown: { ...parts, distanceKm: Math.round(km * 10) / 10 }, version: SCORE_VERSION };
}
