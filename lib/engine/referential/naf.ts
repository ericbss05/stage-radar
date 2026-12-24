import correspondence from "./naf-correspondence.json";

/**
 * Secteur → NAF et ROME → NAF probables, saisis en NAF rév. 2 (2008).
 * La liste NAF 2025 est DÉRIVÉE de la table officielle de l'INSEE (jamais saisie à la main) :
 * les deux nomenclatures n'ont aucun code commun. Liste volontairement courte : chaque code
 * ajoute une unité Sirene par département. Choix produit, à relire.
 */
export const NAF_TABLE_VERSION = 1;

export const SECTOR_NAF: Record<string, readonly string[]> = {
  "Numérique": ["62.01Z", "62.02A", "62.09Z", "58.29C", "63.12Z"],
  Industrie: ["20.42Z", "21.20Z", "25.62B", "26.51B", "28.99B", "29.32Z"],
  Commerce: ["46.90Z", "46.69B", "47.11F", "47.91A", "47.19B"],
  Services: ["70.22Z", "73.11Z", "69.20Z", "78.10Z", "82.30Z"],
  "Santé": ["86.10Z", "32.50A", "46.46Z"],
};

const MARKETING = ["73.11Z", "70.21Z", "70.22Z"];
const SALES = ["46.69B", "46.90Z", "70.22Z"];
const FINANCE = ["64.19Z", "69.20Z"];
const HR = ["78.10Z", "70.22Z"];
const SUPPLY = ["52.29B", "49.41A"];
const DATA = ["62.01Z", "62.02A"];

/** Familles de métiers ROME → NAF probables (préfixe du code ROME ou code complet). */
const ROME_NAF: Record<string, readonly string[]> = {
  M17: MARKETING, E11: MARKETING,
  D14: SALES, M1704: SALES,
  M12: FINANCE, K1911: FINANCE, C13: ["64.19Z", "66.30Z"],
  C11: ["65.12Z", "66.22Z"], C12: ["64.19Z", "66.22Z"],
  M15: HR,
  M11: ["46.90Z", "46.69B"], N13: SUPPLY,
  M14: DATA, M18: DATA,
};

export const probableNaf2008 = (romes: readonly string[]) =>
  [...new Set(romes.flatMap((r) => ROME_NAF[r] ?? ROME_NAF[r.slice(0, 3)] ?? []))].sort();

export const sectorNaf2008 = (sectors: readonly string[]) => [...new Set(sectors.flatMap((s) => SECTOR_NAF[s] ?? []))].sort();

const MAP: Record<string, string[]> = correspondence.map;
export const toNaf2025 = (naf2008: readonly string[]) => [...new Set(naf2008.flatMap((c) => MAP[c] ?? []))].sort();

/** « 6201Z » (La bonne alternance) → « 62.01Z ». */
export const normalizeNaf = (code: string | null | undefined) => {
  const c = code?.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  return c && /^\d{4}[A-Z]$/.test(c) ? `${c.slice(0, 2)}.${c.slice(2)}` : null;
};
