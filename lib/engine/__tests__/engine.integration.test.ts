import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import * as t from "@/db/schema";
import { BudgetExceededError, spend } from "../budget";
import { GOOGLE_DATA_TTL_DAYS, days } from "../config";
import { fetchUnit, planRadar, type FetchJob, type Sources } from "../pipeline/discover";
import { enrichCompany } from "../pipeline/enrich";
import { purgeGoogleData, refreshActive } from "../pipeline/maintenance";
import { expandRadar, getDailySelection, rankRadar } from "../pipeline/rank";
import { saveSireneRecords } from "../store/companies";
import type { SireneRecord } from "../types";
import { fakeEnrichDeps, fakeNetwork, fakeSources, seedStudent, testDb, type TestDb } from "./helpers";

const NOW = new Date("2026-12-24T10:00:00Z");
process.env.ENABLE_LBA = "true";
const LBA = { lbaEnabled: true };

async function drain(db: TestDb, sources: Sources, jobs: FetchJob[], now = NOW) {
  const queue = [...jobs];
  while (queue.length) queue.push(...(await fetchUnit(db, sources, queue.shift()!, now)).next);
}

describe("découverte de bout en bout (fixtures)", () => {
  let db: TestDb;
  beforeAll(async () => { db = await testDb(); });

  it("lit Sirene au curseur, fusionne, exclut, puis sert le cache au second étudiant", async () => {
    const net = fakeNetwork(), sources = fakeSources(net);
    const a = await seedStudent(db, "a"), b = await seedStudent(db, "b");
    const planA = (await planRadar(db, a.id, NOW, LBA))!;
    const planB = (await planRadar(db, b.id, NOW, LBA))!; // lancé avant toute lecture : mêmes unités demandées
    expect(planB.specHash).toBe(planA.specHash);
    await Promise.all([drain(db, sources, planA.jobs), drain(db, sources, planB.jobs)]);

    const units = await db.select().from(t.queryUnits);
    expect(units.every((u) => u.status === "done")).toBe(true);
    // Chaque unité : un appel (deux pages de curseur pour Sirene).
    const n = (s: string) => units.filter((u) => u.source === s).length;
    const sireneSearches = net.calls.filter((c) => c.url.includes("insee") && !new URLSearchParams(c.body).get("q")!.startsWith("siret:"));
    expect(sireneSearches).toHaveLength(2 * n("sirene"));
    expect(net.count("labonneboite")).toBe(n("lbb"));
    expect(net.count("apprentissage")).toBe(n("lba"));
    expect(net.count("access_token")).toBe(1);
    expect(net.calls.find((c) => c.url.includes("insee"))!.headers.get("X-INSEE-Api-Key-Integration")).toBe("cle-fictive");

    const sirens = (await db.select().from(t.establishments)).map((e) => e.siren).sort();
    expect(sirens).toEqual(["111111111", "333333333", "555555555"]); // ni EI (222, 666), ni fermé (444)
    expect(JSON.stringify(await db.select().from(t.unitResults))).not.toMatch(/Paul Martin|66666666600011/);
    expect((await db.select().from(t.excludedEstablishments)).length).toBe(3);
    const signals = await db.select().from(t.companySignals).where(eq(t.companySignals.siret, "11111111100011"));
    expect(new Set(signals.map((s) => s.source))).toEqual(new Set(["sirene", "lbb", "lba"]));

    // Troisième étudiant : zéro appel.
    const before = net.calls.length;
    const c = await seedStudent(db, "c");
    const planC = (await planRadar(db, c.id, NOW, LBA))!;
    expect(planC.jobs).toEqual([]);
    expect(net.calls.length).toBe(before);

    await rankRadar(db, planA.radarId, NOW, LBA);
    const results = await db.select().from(t.radarResults).where(eq(t.radarResults.radarId, planA.radarId));
    expect(results.sort((x, y) => y.score - x.score)[0].siret).toBe("11111111100011");
  });

  it("rafraîchit seulement les unités périmées des radars actifs", async () => {
    expect((await refreshActive(db, NOW, LBA)).jobs).toEqual([]);
    const later = await refreshActive(db, new Date(NOW.getTime() + days(8)), LBA);
    expect(new Set(later.jobs.map((j) => j.source))).toEqual(new Set(["lba", "lbb"])); // Sirene : 30 jours
    expect((await refreshActive(db, new Date(NOW.getTime() + days(40)), LBA)).jobs).toEqual([]); // radars inactifs
  });

  it("LBA coupée : aucun appel, même pour un événement déjà en file", async () => {
    const fresh = await testDb(), net = fakeNetwork();
    const u = await seedStudent(fresh, "off");
    const plan = (await planRadar(fresh, u.id, NOW, { lbaEnabled: false }))!;
    await drain(fresh, fakeSources(net, false), plan.jobs);
    expect(net.count("apprentissage")).toBe(0);
    await expect(fakeSources(net, false).lba.search({ rome: "M1419", lat: 1, lng: 1, radiusKm: 1 })).rejects.toThrow("désactivée");
  });

  it("la suppression d'un compte emporte son radar et ses expositions, pas le cache partagé", async () => {
    const [radar] = await db.select().from(t.radars).limit(1);
    await rankRadar(db, radar.id, NOW, LBA);
    expect((await getDailySelection(db, radar.id, NOW)).length).toBeGreaterThan(0);
    const units = (await db.select().from(t.queryUnits)).length;
    await db.delete(t.users).where(eq(t.users.id, radar.userId));
    expect(await db.select().from(t.exposures).where(eq(t.exposures.userId, radar.userId))).toEqual([]);
    expect(await db.select().from(t.radars).where(eq(t.radars.id, radar.id))).toEqual([]);
    expect(await db.select().from(t.queryUnits)).toHaveLength(units);
  });

  it("subdivise une cellule La bonne alternance saturée quand la réserve baisse", async () => {
    const [radar] = await db.select().from(t.radars).limit(1);
    const [unit] = await db.select().from(t.queryUnits).where(eq(t.queryUnits.source, "lba")).limit(1);
    await db.update(t.queryUnits).set({ saturated: true }).where(eq(t.queryUnits.key, unit.key));
    const jobs = await expandRadar(db, radar.id, NOW, LBA);
    expect(jobs.filter((j) => j.source === "lba")).toHaveLength(7);
    expect(await expandRadar(db, radar.id, NOW, LBA)).not.toContainEqual(expect.objectContaining({ unitKey: jobs[0].unitKey, page: 1 }));
  });
});

/** 400 entreprises autour de Dijon, réparties sur 20 secteurs et 15 communes. */
const many: SireneRecord[] = Array.from({ length: 400 }, (_, i) => ({
  siret: `${200000000 + i}00011`, siren: `${200000000 + i}`, name: `SOCIETE ${i}`, enseigne: null, naf: `${10 + (i % 20)}.00Z`,
  categorieJuridique: "5710", headcountCode: "11", address: null, postcode: "21000", communeCode: `212${10 + (i % 15)}`, city: "DIJON",
  lambertX: 854000 + (i % 20) * 100, lambertY: 6692000 + (i % 17) * 100, active: true, diffusible: true,
}));

describe("non-répétition sur 30 jours simulés", () => {
  it("ne montre aucune entreprise deux fois", async () => {
    const db = await testDb();
    const u = await seedStudent(db, "rep", { radiusKm: 30 });
    const plan = (await planRadar(db, u.id, NOW, LBA))!;
    const [unit] = await db.select().from(t.queryUnits).where(eq(t.queryUnits.source, "sirene")).limit(1);
    await db.insert(t.unitResults).values(many.map((r) => ({ unitKey: unit.key, siret: r.siret, rawSignal: { siret: r.siret, source: "sirene" } })));
    await saveSireneRecords(db, many, NOW);

    const shown: string[] = [];
    for (let d = 0; d < 30; d++) {
      const now = new Date(NOW.getTime() + days(d));
      await rankRadar(db, plan.radarId, now, LBA);
      const today = await getDailySelection(db, plan.radarId, now);
      expect(today, `jour ${d}`).toHaveLength(5);
      expect(await getDailySelection(db, plan.radarId, now)).toHaveLength(5); // rejouer le jour n'ajoute rien
      shown.push(...today.map((s) => s.siren));
    }
    expect(shown).toHaveLength(150);
    expect(new Set(shown).size).toBe(150);
  }, 120_000);
});

describe("enrichissement et budget", () => {
  let db: TestDb;
  beforeAll(async () => {
    db = await testDb();
    const base = { ...many[0], siret: "11111111100011", siren: "111111111", name: "ALPHA LOGICIEL" };
    await saveSireneRecords(db, [base, { ...many[1] }], NOW);
  });

  it("budget atteint : aucun appel, statut budget_blocked, puis reprise", async () => {
    const net = fakeNetwork();
    const budgets = { firecrawl: { day: 1, month: 1000 }, google_places: { day: 50, month: 1000 }, deepinfra: { day: 500, month: 10000 } };
    expect(await enrichCompany(db, { ...fakeEnrichDeps(net), budgets }, "111111111", NOW)).toBe("budget_blocked");
    expect(net.count("firecrawl.dev")).toBe(0); // la recherche coûte 2 crédits : refusée AVANT l'appel
    expect((await db.select().from(t.companyEnrichments))[0].status).toBe("budget_blocked");
    expect((await db.select().from(t.providerUsage)).every((r) => r.used <= 1)).toBe(true);
    expect(await enrichCompany(db, fakeEnrichDeps(net), "111111111", new Date(NOW.getTime() + days(1)))).toBe("done");
  });

  it("enrichit une fois : site vérifié, citations contrôlées, puis cache partagé", async () => {
    const [site] = await db.select().from(t.companySites);
    expect(site).toMatchObject({ status: "found", method: "firecrawl", url: "https://alpha-logiciel.example.com/" });
    const [a] = await db.select().from(t.companyAnalyses);
    expect(a.summary).toMatchObject({ signaux_recrutement: [], clients: "B2B" });
    expect(a.sourceUrls).toHaveLength(2);
    const net = fakeNetwork();
    expect(await enrichCompany(db, fakeEnrichDeps(net), "111111111", new Date(NOW.getTime() + days(2)))).toBe("fresh");
    expect(net.calls).toHaveLength(0);
  });

  it("le budget mensuel tient aussi et rembourse le compteur du jour", async () => {
    const budgets = { firecrawl: { day: 10, month: 0 }, google_places: { day: 1, month: 1 }, deepinfra: { day: 1, month: 1 } };
    const day = new Date("2027-03-01T00:00:00Z");
    await expect(spend(db, "firecrawl", 1, day, budgets)).rejects.toBeInstanceOf(BudgetExceededError);
    const rows = await db.select().from(t.providerUsage).where(eq(t.providerUsage.period, "2027-03-01"));
    expect(rows[0]?.used ?? 0).toBe(0);
  });

  it("passe par Google en dernier, puis purge l'URL avant 30 jours en gardant le place_id", async () => {
    const net = fakeNetwork();
    const deps = fakeEnrichDeps(net);
    deps.firecrawl = { ...deps.firecrawl, search: async () => [] };
    await db.delete(t.companyAnalyses);
    await db.delete(t.companySites);
    expect(await enrichCompany(db, deps, "111111111", NOW)).toBe("done");
    const request = net.calls.find((c) => c.url.includes("places.googleapis"))!;
    expect(request.headers.get("X-Goog-FieldMask")).toBe("places.id,places.websiteUri");
    const [site] = await db.select().from(t.companySites);
    expect(site.method).toBe("google_places");
    expect(site.expiresAt!.getTime() - NOW.getTime()).toBe(days(GOOGLE_DATA_TTL_DAYS));

    expect(await purgeGoogleData(db, new Date(NOW.getTime() + days(20)))).toBe(0);
    expect(await purgeGoogleData(db, new Date(NOW.getTime() + days(29) + 1))).toBe(1);
    const [after] = await db.select().from(t.companySites);
    expect(after).toMatchObject({ url: null, evidence: null, status: "not_found", placeId: "ChIJ-fictif" });
    expect((await db.select().from(t.companyAnalyses))[0].sourceUrls).toEqual([]);
  });
});
