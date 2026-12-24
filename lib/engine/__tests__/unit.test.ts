import { describe, expect, it } from "vitest";
import { POSTE_IDS, SECTEURS } from "@/lib/onboarding/catalog";
import { sireneNaf25SwitchDate, GOOGLE_FIELD_MASK } from "../config";
import { isLbaEnabled } from "../config";
import { departmentsForZone, lambert93ToLatLng } from "../geo";
import { exclusionReason, mergeEstablishment } from "../merge";
import correspondence from "../referential/naf-correspondence.json";
import { SECTOR_NAF, probableNaf2008, toNaf2025 } from "../referential/naf";
import romeFiches from "../referential/rome-fiches.json";
import { POSTE_ROMES } from "../referential/rome";
import { scoreCandidate, scoringContext, type Candidate } from "../score";
import { selectDaily } from "../selection";
import { buildSireneQuery } from "../sources/sirene";
import { buildSpec, specHash, type ProfileInput } from "../spec";
import { planUnits } from "../units";
import { retryAfterSeconds } from "../http";
import { containsSiren, evaluateCandidate } from "../enrich/verify";
import { isAllowedByRobots } from "../enrich/robots";
import { isPublicHttpUrl } from "../enrich/url";
import { checkCitations, CompanyProfile } from "../enrich/describe";
import type { SireneRecord } from "../types";
import { profileJson } from "./helpers";

const profile: ProfileInput = {
  contract: "alternance", postes: ["data-analyse", "product-marketing"], sectors: ["Numérique", "Services"],
  locations: [{ lat: 47.3216, lng: 5.0415, radiusKm: 30 }, { lat: 45.76, lng: 4.84, radiusKm: 10 }],
};

describe("référentiel", () => {
  it("couvre tous les postes et secteurs, avec des codes présents dans les tables officielles", () => {
    expect(Object.keys(POSTE_ROMES).sort()).toEqual([...POSTE_IDS].sort());
    const fiches: Record<string, string> = romeFiches.fiches;
    expect(Object.values(POSTE_ROMES).flat().filter((c) => !fiches[c])).toEqual([]);
    expect(Object.keys(SECTOR_NAF).sort()).toEqual([...SECTEURS].sort());
    const map: Record<string, string[]> = correspondence.map;
    const all = [...Object.values(SECTOR_NAF).flat(), ...probableNaf2008(Object.values(POSTE_ROMES).flat())];
    expect(all.filter((c) => !map[c])).toEqual([]);
    for (const poste of POSTE_IDS) expect(probableNaf2008(POSTE_ROMES[poste]), poste).not.toEqual([]);
  });
  it("sépare NAF 2008 et NAF 2025", () => {
    expect(toNaf2025(["62.01Z"])).toEqual(["62.10Y"]);
  });
});

describe("spécification canonique", () => {
  it("même profil, même empreinte, quel que soit l'ordre, les doublons ou le bruit de coordonnées", () => {
    const same: ProfileInput = {
      contract: "alternance", postes: ["product-marketing", "data-analyse", "data-analyse"], sectors: ["Services", "Numérique"],
      locations: [{ lat: 45.761, lng: 4.8399, radiusKm: 11 }, { lat: 47.32, lng: 5.04, radiusKm: 30 }],
    };
    expect(specHash(buildSpec(same))).toBe(specHash(buildSpec(profile)));
  });
  it("un profil différent change l'empreinte", () => {
    const h = specHash(buildSpec(profile));
    expect(specHash(buildSpec({ ...profile, contract: "stage" }))).not.toBe(h);
    expect(specHash(buildSpec({ ...profile, locations: [{ lat: 47.32, lng: 5.04, radiusKm: 35 }] }))).not.toBe(h);
  });
});

describe("unités", () => {
  const spec = buildSpec({ ...profile, locations: [{ lat: 47.32, lng: 5.04, radiusKm: 30 }] });
  it("LBA seulement en alternance et si activée", () => {
    const sources = (p: ProfileInput, on: boolean) => new Set(planUnits(buildSpec(p), { lbaEnabled: on }).map((u) => u.source));
    expect(sources(profile, true)).toEqual(new Set(["lba", "lbb", "sirene"]));
    expect(sources(profile, false)).toEqual(new Set(["lbb", "sirene"]));
    expect(sources({ ...profile, contract: "stage" }, true)).toEqual(new Set(["lbb", "sirene"]));
    expect(isLbaEnabled({})).toBe(false);
    expect(isLbaEnabled({ ENABLE_LBA: "false" })).toBe(false);
    expect(isLbaEnabled({ ENABLE_LBA: "true" })).toBe(true);
  });
  it("deux profils voisins partagent l'essentiel de leurs unités", () => {
    const keys = (lat: number, radiusKm: number) => new Set(planUnits(buildSpec({ ...profile, locations: [{ lat, lng: 5.04, radiusKm }] }), { lbaEnabled: true }).map((u) => u.key));
    const a = keys(47.32, 30), b = keys(47.29, 25);
    expect([...b].filter((k) => a.has(k)).length / b.size).toBeGreaterThan(0.8);
  });
  it("trouve les départements touchés", () => {
    expect(departmentsForZone(spec.zones[0])).toContain("21");
    expect(departmentsForZone({ lat: 47.32, lng: 5.04, radiusKm: 5 })).toEqual(["21"]);
  });
  it("adapte la requête Sirene à la bascule NAF 2025", () => {
    const before = buildSireneQuery("62.10Y", "21", new Date("2026-12-24"));
    const after = buildSireneQuery("62.10Y", "21", new Date(sireneNaf25SwitchDate().getTime() + 1));
    expect(before).toContain("activitePrincipaleNAF25Etablissement:62.10Y");
    expect(after).toContain("activitePrincipaleEtablissement:62.10Y");
    for (const q of [before, after]) expect(q).toContain("codeCommuneEtablissement:21* AND -categorieJuridiqueUniteLegale:1000");
  });
  it("le field mask Google reste minimal", () => expect(GOOGLE_FIELD_MASK).toBe("places.id,places.websiteUri"));
});

const record: SireneRecord = {
  siret: "11111111100011", siren: "111111111", name: "ALPHA", enseigne: "Sirene enseigne", naf: "62.10Y", categorieJuridique: "5710",
  headcountCode: "11", address: null, postcode: "21000", communeCode: "21231", city: "DIJON", lambertX: 854000, lambertY: 6692000, active: true, diffusible: true,
};

describe("fusion, exclusions, coordonnées", () => {
  it("convertit le Lambert 93 (origine de la projection) et refuse le hors emprise", () => {
    const o = lambert93ToLatLng(700000, 6600000)!;
    expect(o.lat).toBeCloseTo(46.5, 3);
    expect(o.lng).toBeCloseTo(3, 3);
    expect(lambert93ToLatLng(null, 1)).toBeNull();
    expect(lambert93ToLatLng(300000, 1800000)).toBeNull();
  });
  it("fusionne par SIRET avec la priorité de source", () => {
    const m = mergeEstablishment(record, [
      { siret: record.siret, source: "lba", enseigne: "LBA", lat: 1, lng: 1 },
      { siret: record.siret, source: "lbb", enseigne: "LBB", lat: 47.3, lng: 5 },
      { siret: "99999999900099", source: "lbb", enseigne: "autre", lat: 0, lng: 0 },
    ]);
    expect(m).toMatchObject({ name: "ALPHA", enseigne: "LBB", lat: 47.3, lng: 5 });
    const alone = mergeEstablishment(record, []);
    expect(alone.enseigne).toBe("Sirene enseigne");
    expect(alone.lat!).toBeGreaterThan(47);
    expect(alone.lat!).toBeLessThan(48);
  });
  it("exclut entrepreneurs individuels, fermés et non diffusibles", () => {
    expect(exclusionReason(record)).toBeNull();
    expect(exclusionReason({ ...record, categorieJuridique: "1000" })).toBe("individual");
    expect(exclusionReason({ ...record, active: false })).toBe("closed");
    expect(exclusionReason({ ...record, diffusible: false })).toBe("not_diffusible");
  });
});

describe("score", () => {
  const spec = buildSpec({ ...profile, locations: [{ lat: 47.32, lng: 5.04, radiusKm: 30 }] });
  const c: Candidate = { siret: record.siret, siren: record.siren, naf: "62.10Y", headcountCode: "11", communeCode: "21231", lat: 47.32, lng: 5.04, signals: [] };
  const score = (patch: Partial<Candidate>, lba = true, s = spec) => scoreCandidate({ ...c, ...patch }, scoringContext(s, lba));
  it("applique les poids et le détail", () => {
    expect(score({})).toMatchObject({ score: 62, version: 1, breakdown: { signal: 0.2, sector: 1, distance: 1, size: 1, concordance: 0 } });
    expect(score({ signals: [{ source: "lbb", hiringPotential: 100 }, { source: "sirene" }] })!.score).toBe(100);
  });
  it("LBA compte selon le contrat, et pas du tout si désactivée", () => {
    const signals = [{ source: "lba" as const }];
    expect(score({ signals })!.breakdown.signal).toBe(0.8);
    expect(score({ signals }, true, { ...spec, contract: "stage" })!.breakdown.signal).toBe(0.4);
    expect(score({ signals }, false)!.breakdown.signal).toBe(0.2);
  });
  it("écarte hors rayon et sans coordonnées", () => {
    expect(score({ lat: 48.86, lng: 2.35 })).toBeNull();
    expect(score({ lat: null })).toBeNull();
  });
});

describe("sélection", () => {
  const make = (n: number, patch: (i: number) => object = () => ({})) =>
    Array.from({ length: n }, (_, i) => ({ siret: `${100000000 + i}00011`, siren: `${100000000 + i}`, score: 100 - (i % 90), naf: `${10 + (i % 20)}.00Z`, communeCode: `${i % 15}`, ...patch(i) }));
  const run = (c: ReturnType<typeof make>, excluded: string[] = []) => selectDaily(c, { quota: 5, excludedSirens: new Set(excluded), seed: "u:2026-12-24" });
  it("est déterministe, respecte le quota et la diversité", () => {
    const picked = run(make(200));
    expect(picked).toHaveLength(5);
    expect(run(make(200))).toEqual(picked);
    const one = run(make(50, () => ({ naf: "62.10Y" })));
    expect(one).toHaveLength(2); // au plus 2 du même secteur, même s'il reste des places
    expect(run(make(50, () => ({ communeCode: "21231" })))).toHaveLength(5); // une seule commune : critère relâché
  });
  it("n'affiche jamais un SIREN exclu et pénalise l'effet de foule", () => {
    expect(run(make(10), ["100000000"]).map((c) => c.siren)).not.toContain("100000000");
    const crowded = make(10, (i) => (i === 0 ? { shownThisWeek: 11 } : {}));
    expect(run(crowded)[0].siren).not.toBe("100000000");
  });
});

describe("site web, robots, citations", () => {
  const company = { siren: "111111111", name: "ALPHA LOGICIEL SAS", enseigne: null, postcode: "21000", city: "Dijon" };
  it("reconnaît SIREN, SIRET et TVA, pas un nombre voisin", () => {
    for (const t of ["SIREN 111 111 111", "SIRET : 111 111 111 00011", "TVA FR40111111111"]) expect(containsSiren(t, "111111111"), t).toBe(true);
    for (const t of ["1111111112", "9111111111", "rien"]) expect(containsSiren(t, "111111111"), t).toBe(false);
  });
  it("n'accepte un site que si le SIREN y figure", () => {
    expect(evaluateCandidate("https://alpha-logiciel.fr", "21000 Dijon", company).status).toBe("ambiguous");
    expect(evaluateCandidate("https://x.fr", "SIREN 111111111", company).status).toBe("found");
    expect(evaluateCandidate("https://www.societe.com/a", "SIREN 111111111", company).status).toBe("not_found");
  });
  it("respecte robots.txt et refuse les adresses internes", () => {
    const txt = "User-agent: *\nDisallow: /\nAllow: /mentions";
    expect(isAllowedByRobots(txt, "/")).toBe(false);
    expect(isAllowedByRobots(txt, "/mentions-legales")).toBe(true);
    expect(isAllowedByRobots("User-agent: StageRadarBot\nDisallow: /\n\nUser-agent: *\nAllow: /", "/a")).toBe(false);
    for (const u of ["http://127.0.0.1/", "http://localhost/", "http://10.0.0.1/", "file:///etc/passwd", "http://[::1]/", "https://a.internal/"]) expect(isPublicHttpUrl(u), u).toBe(false);
  });
  it("retire les affirmations sans citation retrouvée", () => {
    const source = "Nous développons des logiciels de planification pour les hôpitaux.";
    const { profile: p, lowConfidence } = checkCitations(CompanyProfile.parse(profileJson), source);
    expect(p.offres).toHaveLength(1);
    expect(p.signaux_recrutement).toEqual([]); // citation inventée
    expect(p.technologies).toEqual([]); // jamais citée
    expect(p.preuves).toHaveLength(3);
    expect(lowConfidence).toBe(false);
    expect(checkCitations(CompanyProfile.parse(profileJson), "autre texte").lowConfidence).toBe(true);
  });
  it("lit retry-after et x-ratelimit-reset", () => {
    expect(retryAfterSeconds(new Headers({ "retry-after": "12" }))).toBe(12);
    expect(retryAfterSeconds(new Headers({ "x-ratelimit-reset": "30" }))).toBe(30);
    expect(retryAfterSeconds(new Headers())).toBe(60);
  });
});
