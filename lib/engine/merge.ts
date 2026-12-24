import { lambert93ToLatLng } from "./geo";
import type { SireneRecord, SizeBand, SourceSignal } from "./types";

export type ExclusionReason = "individual" | "closed" | "not_diffusible" | "not_found";

/** §7 : exclusions appliquées AVANT stockage. */
export function exclusionReason(r: SireneRecord): ExclusionReason | null {
  if (r.categorieJuridique === "1000") return "individual";
  if (!r.diffusible || r.name.includes("[ND]")) return "not_diffusible";
  if (!r.active) return "closed";
  return null;
}

export type MergedEstablishment = {
  siret: string; siren: string; name: string; enseigne: string | null; naf: string | null;
  categorieJuridique: string | null; headcountCode: string | null; address: string | null;
  postcode: string | null; communeCode: string | null; city: string | null; lat: number | null; lng: number | null;
};

/** Fusion par SIRET, avec la priorité de source du tableau du §7. */
export function mergeEstablishment(record: SireneRecord, signals: readonly SourceSignal[]): MergedEstablishment {
  const own = signals.filter((s) => s.siret === record.siret);
  const ordered = [...own.filter((s) => s.source === "lbb"), ...own.filter((s) => s.source === "lba")];
  const located = ordered.find((s) => s.lat != null && s.lng != null);
  const coords = located ? { lat: located.lat!, lng: located.lng! } : lambert93ToLatLng(record.lambertX, record.lambertY);
  const { siret, siren, name, naf, categorieJuridique, headcountCode, address, postcode, communeCode, city } = record;
  return { siret, siren, name, naf, categorieJuridique, headcountCode, address, postcode, communeCode, city, enseigne: ordered.find((s) => s.enseigne)?.enseigne ?? record.enseigne, lat: coords?.lat ?? null, lng: coords?.lng ?? null };
}

/** Tranches d'effectif INSEE → taille. « NN » ou absente : inconnue. */
export function sizeBand(code: string | null | undefined): SizeBand | null {
  if (!code || code === "NN") return null;
  const n = Number(code);
  if (!Number.isFinite(n)) return null;
  return n <= 3 ? "tpe" : n <= 31 ? "pme" : n <= 51 ? "eti" : "ge";
}

export const HEADCOUNT_LABEL: Record<string, string> = {
  "00": "0 salarié", "01": "1 ou 2 salariés", "02": "3 à 5 salariés", "03": "6 à 9 salariés", "11": "10 à 19 salariés",
  "12": "20 à 49 salariés", "21": "50 à 99 salariés", "22": "100 à 199 salariés", "31": "200 à 249 salariés",
  "32": "250 à 499 salariés", "41": "500 à 999 salariés", "42": "1 000 à 1 999 salariés", "51": "2 000 à 4 999 salariés",
  "52": "5 000 à 9 999 salariés", "53": "10 000 salariés et plus",
};
