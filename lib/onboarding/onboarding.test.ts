import { describe, expect, it } from "vitest";
import { DUREES, POSTES, familyOf } from "./catalog";
import { consentsSchema, fieldErrors, searchSchema, todayIso, zoneSchema } from "./schemas";
import { firstIncompleteStep, maxReachableStep, resolveStep } from "./steps";
import { resolvePlace, ZONE_MESSAGES } from "./zone";
import { GeocoderUnavailableError, type Geocoder, type Place } from "@/lib/geo";
import { createBanGeocoder, roundCoord } from "@/lib/geo/ban";
import { windowStartFor } from "@/lib/rate-limit";

const FUTURE = `${Number(todayIso().slice(0, 4)) + 1}-09-01`;
const validSearch = { kind: "stage", durationMonths: 6, startDate: FUTURE, jobs: ["vente"] };

describe("étape 1 : consentements", () => {
  it("exige les deux consentements obligatoires, avec les messages de la maquette", () => {
    const r = consentsSchema.safeParse({ cgu: false, profil: false, newsletterBeta: false });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrors(r.error);
      expect(e.cgu).toBe("Pour continuer, accepte les conditions d’utilisation et la politique de confidentialité.");
      expect(e.profil).toBe("Sans cet accord, Stage Radar ne peut pas classer les entreprises pour toi.");
    }
  });
  it("accepte sans la bêta (facultative)", () => {
    expect(consentsSchema.safeParse({ cgu: true, profil: true, newsletterBeta: false }).success).toBe(true);
  });
  it("refuse un type inattendu", () => {
    expect(consentsSchema.safeParse({ cgu: "true", profil: true, newsletterBeta: false }).success).toBe(false);
  });
});

describe("étape 2 : recherche", () => {
  it("accepte une saisie valide", () => expect(searchSchema.safeParse(validSearch).success).toBe(true));
  it("exige une date de début et au moins un poste", () => {
    const r = searchSchema.safeParse({ ...validSearch, startDate: "", jobs: [] });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error)).toMatchObject({ startDate: "Choisis une date de début visée.", jobs: "Choisis au moins un poste visé." });
  });
  it("refuse plus de 3 postes, un doublon, un poste inconnu", () => {
    const four = POSTES.slice(0, 4).map((p) => p.id);
    expect(searchSchema.safeParse({ ...validSearch, jobs: four }).success).toBe(false);
    expect(searchSchema.safeParse({ ...validSearch, jobs: ["vente", "vente"] }).success).toBe(false);
    expect(searchSchema.safeParse({ ...validSearch, jobs: ["poste-inventé"] }).success).toBe(false);
  });
  it("refuse une date passée, impossible ou absurde", () => {
    for (const startDate of ["2020-01-01", "2027-02-31", "9999-01-01", "pas-une-date"]) expect(searchSchema.safeParse({ ...validSearch, startDate }).success, startDate).toBe(false);
  });
  it("refuse une durée hors liste et un type inconnu", () => {
    expect(searchSchema.safeParse({ ...validSearch, durationMonths: 5 }).success).toBe(false);
    expect(searchSchema.safeParse({ ...validSearch, kind: "cdi" }).success).toBe(false);
    for (const d of DUREES) expect(searchSchema.safeParse({ ...validSearch, durationMonths: d.months }).success).toBe(true);
  });
  it("associe la famille de poste (vente → sales, marketing → marketing, autre → aucune)", () => {
    expect(familyOf("vente")).toBe("sales");
    expect(familyOf("marketing-digital")).toBe("marketing");
    expect(familyOf("audit")).toBeNull();
  });
});

describe("étape 3 : zone (1 à 3 localisations)", () => {
  const loc = { place: "Dijon", radiusKm: 30 };
  const ok = { locations: [loc], sectors: [] };
  it("accepte une localisation, ou trois", () => {
    expect(zoneSchema.safeParse(ok).success).toBe(true);
    expect(zoneSchema.safeParse({ ...ok, locations: [loc, { place: "Lyon", radiusKm: 20 }, { place: "Paris", radiusKm: 10 }] }).success).toBe(true);
  });
  it("refuse zéro ou quatre localisations", () => {
    const none = zoneSchema.safeParse({ ...ok, locations: [] });
    expect(none.success).toBe(false);
    if (!none.success) expect(fieldErrors(none.error, true).locations).toBe("Indique au moins une localisation.");
    expect(zoneSchema.safeParse({ ...ok, locations: Array(4).fill(loc) }).success).toBe(false);
  });
  it("exige une ville dans chaque ligne, avec l'erreur rattachée à la bonne ligne", () => {
    const r = zoneSchema.safeParse({ ...ok, locations: [loc, { place: "   ", radiusKm: 30 }] });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error, true)["locations.1.place"]).toBe("Indique une ville ou un code postal pour centrer la recherche.");
  });
  it("borne le rayon de chaque ligne : 5 à 100 km, par pas de 5", () => {
    for (const radiusKm of [0, 4, 7, 105, 101, 30.5]) expect(zoneSchema.safeParse({ ...ok, locations: [{ ...loc, radiusKm }] }).success, String(radiusKm)).toBe(false);
    for (const radiusKm of [5, 30, 100]) expect(zoneSchema.safeParse({ ...ok, locations: [{ ...loc, radiusKm }] }).success).toBe(true);
  });
  it("refuse un secteur inconnu", () => expect(zoneSchema.safeParse({ ...ok, sectors: ["Armement"] }).success).toBe(false));
});

describe("reprise à la bonne étape", () => {
  const none = { consentsOk: false, searchOk: false, zoneOk: false };
  it("commence à 1, puis avance selon ce qui est enregistré", () => {
    expect(firstIncompleteStep(none)).toBe(1);
    expect(firstIncompleteStep({ ...none, consentsOk: true })).toBe(2);
    expect(firstIncompleteStep({ consentsOk: true, searchOk: true, zoneOk: false })).toBe(3);
    expect(firstIncompleteStep({ consentsOk: true, searchOk: true, zoneOk: true })).toBe(4);
  });
  it("n'ouvre pas une étape dont une obligatoire manque", () => {
    expect(resolveStep("4", { ...none, consentsOk: true })).toEqual({ step: 2, redirect: true });
    expect(resolveStep("5", none)).toEqual({ step: 1, redirect: true });
  });
  it("laisse revenir en arrière et accède au récapitulatif quand 1 à 3 sont faites", () => {
    const all = { consentsOk: true, searchOk: true, zoneOk: true };
    expect(maxReachableStep(all)).toBe(5);
    expect(resolveStep("5", all)).toEqual({ step: 5, redirect: false });
    expect(resolveStep("1", all)).toEqual({ step: 1, redirect: false });
  });
  it("traite une valeur absente ou invalide", () => {
    expect(resolveStep(undefined, none)).toEqual({ step: 1, redirect: true });
    expect(resolveStep("abc", { consentsOk: true, searchOk: false, zoneOk: false })).toEqual({ step: 2, redirect: true });
    expect(resolveStep("0", none)).toEqual({ step: 1, redirect: true });
    expect(resolveStep("9", { consentsOk: true, searchOk: true, zoneOk: true })).toEqual({ step: 5, redirect: true });
  });
});

describe("résolution de la commune (géocodeur factice)", () => {
  const dijon: Place = { city: "Dijon", postcode: "21000", citycode: "21231", lat: 47.33, lng: 5.03, context: "21, Côte-d'Or" };
  const autre: Place = { ...dijon, city: "Fontaine-lès-Dijon", citycode: "21278" };
  const geo = (places: Place[]): Geocoder => ({ searchPlaces: async () => places });

  it("prend le premier résultat, ou la suggestion choisie", async () => {
    expect(await resolvePlace({ place: "Dijon" }, geo([dijon, autre]))).toEqual({ ok: true, place: dijon });
    expect(await resolvePlace({ place: "Dijon", citycode: "21278" }, geo([dijon, autre]))).toEqual({ ok: true, place: autre });
  });
  it("renvoie une erreur claire si rien n'est trouvé", async () => {
    expect(await resolvePlace({ place: "Zzzzzz" }, geo([]))).toEqual({ ok: false, error: ZONE_MESSAGES.notFound });
  });
  it("renvoie une erreur claire (sans blocage) si le service est indisponible", async () => {
    const down: Geocoder = { searchPlaces: async () => { throw new GeocoderUnavailableError(); } };
    expect(await resolvePlace({ place: "Dijon" }, down)).toEqual({ ok: false, error: ZONE_MESSAGES.unavailable });
  });
  it("n'appelle pas le service pour moins de 3 caractères", async () => {
    let called = false;
    await resolvePlace({ place: "Di" }, { searchPlaces: async () => ((called = true), []) });
    expect(called).toBe(false);
  });
});

describe("géocodeur BAN", () => {
  const feature = (lng: number, lat: number) => ({
    geometry: { coordinates: [lng, lat] },
    properties: { name: "Dijon", city: "Dijon", postcode: "21000", citycode: "21231", context: "21, Côte-d'Or, Bourgogne-Franche-Comté" },
  });
  const fakeFetch = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

  it("arrondit les coordonnées à ~1 km (2 décimales) avant de les rendre", async () => {
    const [p] = await createBanGeocoder(fakeFetch({ features: [feature(5.033601, 47.331953)] })).searchPlaces("Dijon");
    expect(p).toMatchObject({ city: "Dijon", postcode: "21000", lat: 47.33, lng: 5.03 });
    expect(roundCoord(2.349999)).toBe(2.35);
  });
  it("traduit toute panne (HTTP, réseau, format inattendu) en GeocoderUnavailableError", async () => {
    await expect(createBanGeocoder(fakeFetch({}, false)).searchPlaces("Dijon")).rejects.toBeInstanceOf(GeocoderUnavailableError);
    await expect(createBanGeocoder(fakeFetch({ pasDeFeatures: 1 })).searchPlaces("Dijon")).rejects.toBeInstanceOf(GeocoderUnavailableError);
    await expect(createBanGeocoder((async () => { throw new Error("secret dijon"); }) as unknown as typeof fetch).searchPlaces("Dijon")).rejects.not.toThrow(/secret/);
  });
  it("n'envoie que la saisie, restreinte aux communes", async () => {
    let url = "";
    await createBanGeocoder((async (u: string) => ((url = u), { ok: true, json: async () => ({ features: [] }) })) as unknown as typeof fetch).searchPlaces("21000");
    expect(url).toContain("type=municipality");
    expect(url).toContain("q=21000");
    expect(url).not.toMatch(/user|email|key/i);
  });
});

describe("limite de débit : fenêtres", () => {
  it("aligne la fenêtre sur l'heure ou la minute", () => {
    const t = Date.UTC(2026, 11, 11, 13, 37, 12);
    expect(windowStartFor(t, 3600).toISOString()).toBe("2026-12-11T13:00:00.000Z");
    expect(windowStartFor(t, 60).toISOString()).toBe("2026-12-11T13:37:00.000Z");
  });
});
