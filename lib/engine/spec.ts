import { createHash } from "node:crypto";
import { z } from "zod";
import { ALGO_VERSION } from "./config";
import { probableNaf2008, sectorNaf2008, toNaf2025 } from "./referential/naf";
import { romesForPostes } from "./referential/rome";

/**
 * Spécification canonique (§4.3). Écart avec le dossier : `zones` (1 à 3, rayon propre à chacune)
 * remplace `center` + `radiusKm`, et `sectors` est conservé pour le score.
 */
const zone = z.object({ lat: z.number(), lng: z.number(), radiusKm: z.number().int().positive() });
export const searchSpecSchema = z.object({
  v: z.literal(ALGO_VERSION),
  contract: z.enum(["stage", "alternance"]),
  romes: z.array(z.string()),
  sectors: z.array(z.string()),
  naf2008: z.array(z.string()),
  naf2025: z.array(z.string()),
  zones: z.array(zone).min(1),
  diplomaLevel: z.union([z.literal(6), z.literal(7)]).optional(),
  sizes: z.array(z.enum(["tpe", "pme", "eti", "ge"])).optional(),
});
export type SearchSpec = z.infer<typeof searchSpecSchema>;

export type ProfileInput = {
  contract: "stage" | "alternance";
  postes: string[];
  sectors: string[];
  locations: { lat: number; lng: number; radiusKm: number }[];
  diplomaLevel?: 6 | 7;
  sizes?: ("tpe" | "pme" | "eti" | "ge")[];
};

const uniqSorted = <T extends string>(a: readonly T[]) => [...new Set(a)].sort();
/** 0,01° ; « + 0 » évite -0. */
const coord = (n: number) => Math.round(n * 100) / 100 + 0;

export function buildSpec(p: ProfileInput): SearchSpec {
  const romes = romesForPostes(p.postes);
  const sectors = uniqSorted(p.sectors);
  const naf2008 = sectors.length ? sectorNaf2008(sectors) : probableNaf2008(romes);
  const zones = new Map<string, SearchSpec["zones"][number]>();
  for (const l of p.locations) {
    const z0 = { lat: coord(l.lat), lng: coord(l.lng), radiusKm: Math.max(5, Math.round(l.radiusKm / 5) * 5) };
    zones.set(`${z0.lat}|${z0.lng}|${z0.radiusKm}`, z0);
  }
  return searchSpecSchema.parse({
    v: ALGO_VERSION,
    contract: p.contract,
    romes,
    sectors,
    naf2008,
    naf2025: toNaf2025(naf2008),
    zones: [...zones.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, z0]) => z0),
    ...(p.diplomaLevel ? { diplomaLevel: p.diplomaLevel } : {}),
    ...(p.sizes?.length ? { sizes: uniqSorted(p.sizes) } : {}),
  });
}

/** JSON à clés triées : même objet, même chaîne. */
export function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, x]) => `${JSON.stringify(k)}:${stableStringify(x)}`)
      .join(",")}}`;
  }
  return JSON.stringify(v);
}

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const specHash = (spec: SearchSpec) => sha256(stableStringify(spec));
