import { z } from "zod";
import { SIRENE_PAGE_SIZE, sireneNaf25SwitchDate } from "../config";
import { requestJson, requireEnv, type Fetch } from "../http";
import type { SireneRecord } from "../types";

const BASE = "https://api.insee.fr/api-sirene/3.11";
const str = z.string().nullish();

const etablissement = z.object({
  siren: z.string(),
  siret: z.string(),
  statutDiffusionEtablissement: str,
  trancheEffectifsEtablissement: str,
  activitePrincipaleNAF25Etablissement: str,
  uniteLegale: z.object({ categorieJuridiqueUniteLegale: str, denominationUniteLegale: str }),
  adresseEtablissement: z.object({
    numeroVoieEtablissement: str, typeVoieEtablissement: str, libelleVoieEtablissement: str,
    codePostalEtablissement: str, libelleCommuneEtablissement: str, codeCommuneEtablissement: str,
    coordonneeLambertAbscisseEtablissement: str, coordonneeLambertOrdonneeEtablissement: str,
  }),
  periodesEtablissement: z.array(z.object({
    dateFin: str, etatAdministratifEtablissement: str, activitePrincipaleEtablissement: str, enseigne1Etablissement: str,
  })).min(1),
});
const response = z.object({
  header: z.object({ total: z.number(), curseur: str, curseurSuivant: str }),
  etablissements: z.array(etablissement),
});

const isAfterSwitch = (now: Date) => now >= sireneNaf25SwitchDate();

/** Requête multicritère d'une unité. La variable NAF 2025 dépend de la date de bascule. */
export function buildSireneQuery(naf2025: string, department: string, now = new Date()): string {
  const activity = isAfterSwitch(now)
    ? `periode(etatAdministratifEtablissement:A AND activitePrincipaleEtablissement:${naf2025})`
    : `periode(etatAdministratifEtablissement:A) AND activitePrincipaleNAF25Etablissement:${naf2025}`;
  return `${activity} AND codeCommuneEtablissement:${department}* AND -categorieJuridiqueUniteLegale:1000`;
}

function parseRecord(e: z.infer<typeof etablissement>, now: Date): SireneRecord {
  const a = e.adresseEtablissement;
  // La période courante est celle sans date de fin (la première renvoyée).
  const current = e.periodesEtablissement.find((p) => !p.dateFin) ?? e.periodesEtablissement[0];
  const num = (v: string | null | undefined) => (v && Number.isFinite(Number(v)) ? Number(v) : null);
  return {
    siret: e.siret,
    siren: e.siren,
    name: e.uniteLegale.denominationUniteLegale?.trim() || current.enseigne1Etablissement || "Entreprise sans dénomination",
    enseigne: current.enseigne1Etablissement ?? null,
    naf: (isAfterSwitch(now) ? current.activitePrincipaleEtablissement : e.activitePrincipaleNAF25Etablissement) ?? null,
    categorieJuridique: e.uniteLegale.categorieJuridiqueUniteLegale ?? null,
    headcountCode: e.trancheEffectifsEtablissement ?? null,
    address: [a.numeroVoieEtablissement, a.typeVoieEtablissement, a.libelleVoieEtablissement].filter(Boolean).join(" ") || null,
    postcode: a.codePostalEtablissement ?? null,
    communeCode: a.codeCommuneEtablissement ?? null,
    city: a.libelleCommuneEtablissement ?? null,
    lambertX: num(a.coordonneeLambertAbscisseEtablissement),
    lambertY: num(a.coordonneeLambertOrdonneeEtablissement),
    active: current.etatAdministratifEtablissement === "A",
    diffusible: e.statutDiffusionEtablissement == null || e.statutDiffusionEtablissement === "O",
  };
}

export type SirenePage = { records: SireneRecord[]; total: number; nextCursor: string | null };

export interface CompanySource {
  searchPage(p: { naf2025: string; department: string; cursor?: string }): Promise<SirenePage>;
  lookup(sirets: string[]): Promise<SireneRecord[]>;
}

export function createSirene(fetchImpl: Fetch = fetch, apiKey?: string, clock: () => Date = () => new Date()): CompanySource {
  async function post(q: string, cursor: string): Promise<SirenePage> {
    const json = await requestJson("sirene", fetchImpl, `${BASE}/siret`, {
      method: "POST",
      headers: { "X-INSEE-Api-Key-Integration": apiKey ?? requireEnv("SIRENE_API_KEY"), Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ q, nombre: String(SIRENE_PAGE_SIZE), curseur: cursor }).toString(),
    }, { emptyOn404: true }); // Sirene répond 404 quand aucun établissement ne correspond.
    if (json === null) return { records: [], total: 0, nextCursor: null };
    const { header, etablissements } = response.parse(json);
    const done = !header.curseurSuivant || header.curseurSuivant === cursor || etablissements.length === 0;
    return { records: etablissements.map((e) => parseRecord(e, clock())), total: header.total, nextCursor: done ? null : header.curseurSuivant! };
  }
  return {
    async searchPage({ naf2025, department, cursor = "*" }) {
      return post(buildSireneQuery(naf2025, department, clock()), cursor);
    },
    async lookup(sirets) {
      if (!sirets.length) return [];
      return (await post(sirets.map((s) => `siret:${s}`).join(" OR "), "*")).records;
    },
  };
}
