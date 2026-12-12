import { config } from "dotenv";
import { eq, sql } from "drizzle-orm";
import type { Place } from "@/lib/geo";
import { afterAll, describe, expect, it } from "vitest";

config({ path: ".env.local" });

// Tests d'intégration sur la base de DÉVELOPPEMENT (Neon) : ne tournent que si RUN_DB_TESTS=1.
// Ils créent des utilisateurs synthétiques (« user_test_… ») et les suppriment à la fin (cascade).
const run = process.env.RUN_DB_TESTS === "1" && process.env.NODE_ENV !== "production";

/* eslint-disable @typescript-eslint/no-explicit-any */
describe.skipIf(!run)("onboarding sur la base réelle", () => {
  const created: string[] = [];
  const stamp = Date.now();

  async function newUser(tag: string) {
    const { upsertUser } = await import("@/db/queries/users");
    const clerkUserId = `user_test_${stamp}_${tag}`;
    created.push(clerkUserId);
    return upsertUser({ clerkUserId, email: `${tag}@exemple.invalid`, firstName: tag });
  }

  afterAll(async () => {
    const { deleteUserByClerkId } = await import("@/db/queries/users");
    for (const id of created) await deleteUserByClerkId(id);
  });

  const FUTURE = `${new Date().getFullYear() + 1}-09-01`;
  const search = { kind: "stage", durationMonths: 6, startDate: FUTURE, jobs: ["vente", "audit"] };
  const dijon = { searchPlaces: async () => [{ city: "Dijon", postcode: "21000", citycode: "21231", lat: 47.33, lng: 5.03, context: "21" }] };

  it("historique des consentements : ajout, pas de doublon, retrait", async () => {
    const s = await import("@/lib/onboarding/service");
    const q = await import("@/db/queries/onboarding");
    const { getDb } = await import("@/db");
    const { consents } = await import("@/db/schema");
    const u = await newUser("consent");

    expect((await s.submitConsents(u.id, { cgu: false, profil: true, newsletterBeta: false })).ok).toBe(false);
    expect(await getDb().select().from(consents).where(eq(consents.userId, u.id))).toHaveLength(0); // refus : rien d'écrit

    expect((await s.submitConsents(u.id, { cgu: true, profil: true, newsletterBeta: true })).ok).toBe(true);
    expect((await s.submitConsents(u.id, { cgu: true, profil: true, newsletterBeta: true })).ok).toBe(true); // rejouer : pas de doublon
    let rows = await getDb().select().from(consents).where(eq(consents.userId, u.id));
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.textVersion === "0.2-brouillon" && r.granted)).toBe(true);

    await s.submitConsents(u.id, { cgu: true, profil: true, newsletterBeta: false }); // retrait de la bêta
    rows = await getDb().select().from(consents).where(eq(consents.userId, u.id));
    expect(rows).toHaveLength(4);
    expect((await q.getLatestConsents(u.id)).newsletter_beta).toBe(false);
    expect(Object.keys(rows[0]).sort()).toEqual(["createdAt", "granted", "id", "textVersion", "type", "userId"]); // aucune IP
  });

  it("parcours complet : ordre des étapes, reprise, transaction finale", async () => {
    const s = await import("@/lib/onboarding/service");
    const q = await import("@/db/queries/onboarding");
    const { getDb } = await import("@/db");
    const { permissions, searchProfiles } = await import("@/db/schema");
    const u = await newUser("flow");

    expect((await s.submitSearch(u.id, search)).ok).toBe(false); // pas sans consentement
    expect((await q.getOnboardingState(u.id)).progress).toEqual({ consentsOk: false, searchOk: false, zoneOk: false });
    await s.submitConsents(u.id, { cgu: true, profil: true, newsletterBeta: false });
    expect((await s.submitZone(u.id, { locations: [{ place: "Dijon", radiusKm: 30 }], sectors: [] }, dijon)).ok).toBe(false); // pas avant l'étape 2
    expect((await s.submitSearch(u.id, search)).ok).toBe(true);
    expect((await q.getOnboardingState(u.id)).progress).toEqual({ consentsOk: true, searchOk: true, zoneOk: false });
    expect((await s.submitFinal(u.id)).ok).toBe(false); // incomplet : refusé, rien posé
    expect((await getDb().select().from(permissions).where(eq(permissions.userId, u.id)))).toHaveLength(0);

    // Zone introuvable : erreur claire, rien d'enregistré
    const empty = await s.submitZone(u.id, { locations: [{ place: "Zzzzzz", radiusKm: 30 }], sectors: [] }, { searchPlaces: async () => [] });
    expect(empty).toMatchObject({ ok: false, errors: { "locations.0.place": expect.stringContaining("pas trouvé") } });

    expect((await s.submitZone(u.id, { locations: [{ place: "Dijon", radiusKm: 25 }], sectors: ["Numérique"] }, dijon)).ok).toBe(true);
    const p = await q.getSearchProfile(u.id);
    expect(p).toMatchObject({ city: "Dijon", postcode: "21000", lat: 47.33, lng: 5.03, radiusKm: 25, durationMonths: 6 });
    expect(p!.locations).toEqual([expect.objectContaining({ city: "Dijon", postcode: "21000", citycode: "21231", radiusKm: 25, position: 1 })]);
    expect(p!.jobs.map((j) => j.jobRef)).toEqual(["vente", "audit"]);

    // Modifier les postes remplace l'ancienne liste
    await s.submitSearch(u.id, { ...search, jobs: ["audit"] });
    expect((await q.getSearchProfile(u.id))!.jobs.map((j) => j.jobRef)).toEqual(["audit"]);
    expect((await q.getSearchProfile(u.id))!.city).toBe("Dijon"); // la zone n'est pas perdue

    expect((await s.submitFinal(u.id)).ok).toBe(true);
    const { users } = await import("@/db/schema");
    const [after] = await getDb().select().from(users).where(eq(users.id, u.id));
    expect(after.onboardingCompletedAt).toBeInstanceOf(Date);
    const perms = await getDb().select().from(permissions).where(eq(permissions.userId, u.id));
    expect(perms).toEqual([expect.objectContaining({ sendApplications: false, attachCv: false, nightlyRefresh: false })]);

    const first = after.onboardingCompletedAt!.getTime();
    await s.submitFinal(u.id); // idempotent
    const [again] = await getDb().select().from(users).where(eq(users.id, u.id));
    expect(again.onboardingCompletedAt!.getTime()).toBe(first);
    expect(await getDb().select().from(searchProfiles).where(eq(searchProfiles.userId, u.id))).toHaveLength(1);
  });

  it("plusieurs localisations : ordre, rayons propres, remplacement, doublon refusé, miroir de la n° 1", async () => {
    const s = await import("@/lib/onboarding/service");
    const q = await import("@/db/queries/onboarding");
    const u = await newUser("multi");
    await s.submitConsents(u.id, { cgu: true, profil: true, newsletterBeta: false });
    await s.submitSearch(u.id, search);
    const places: Record<string, Place> = {
      Dijon: { city: "Dijon", postcode: "21000", citycode: "21231", lat: 47.33, lng: 5.03, context: "21" },
      Lyon: { city: "Lyon", postcode: "69001", citycode: "69123", lat: 45.76, lng: 4.84, context: "69" },
      Paris: { city: "Paris", postcode: "75001", citycode: "75056", lat: 48.86, lng: 2.35, context: "75" },
    };
    const geo = { searchPlaces: async (query: string) => [places[query]].filter(Boolean) };
    const loc = (place: string, radiusKm: number) => ({ place, radiusKm });

    expect((await s.submitZone(u.id, { locations: [loc("Lyon", 20), loc("Dijon", 50), loc("Paris", 10)], sectors: [] }, geo)).ok).toBe(true);
    let p = (await q.getSearchProfile(u.id))!;
    expect(p.locations.map((l) => [l.position, l.city, l.radiusKm])).toEqual([[1, "Lyon", 20], [2, "Dijon", 50], [3, "Paris", 10]]);
    expect(p).toMatchObject({ city: "Lyon", radiusKm: 20, postcode: "69001" }); // colonnes historiques = localisation n° 1

    // doublon (même commune deux fois) : refusé, l'ancien état reste
    const dup = await s.submitZone(u.id, { locations: [loc("Dijon", 20), loc("Dijon", 30)], sectors: [] }, geo);
    expect(dup).toMatchObject({ ok: false, errors: { "locations.1.place": "Cette commune est déjà dans ta liste." } });
    expect((await q.getSearchProfile(u.id))!.locations).toHaveLength(3);

    // une ligne introuvable : erreur sur CETTE ligne, rien n'est modifié
    const bad = await s.submitZone(u.id, { locations: [loc("Dijon", 20), loc("Zzz", 30)], sectors: [] }, geo);
    expect(bad).toMatchObject({ ok: false, errors: { "locations.1.place": expect.stringContaining("pas trouvé") } });
    expect((await q.getSearchProfile(u.id))!.locations.map((l) => l.city)).toEqual(["Lyon", "Dijon", "Paris"]);

    // remplacement par une seule
    expect((await s.submitZone(u.id, { locations: [loc("Paris", 40)], sectors: [] }, geo)).ok).toBe(true);
    p = (await q.getSearchProfile(u.id))!;
    expect(p.locations.map((l) => l.city)).toEqual(["Paris"]);
    expect(p.city).toBe("Paris");
    // 4 lignes : refusées par la validation
    expect((await s.submitZone(u.id, { locations: Array(4).fill(loc("Paris", 5)), sectors: [] }, geo)).ok).toBe(false);
  });

  it("CV : refusé sans consentement, traité avec, supprimé à la demande", async () => {
    const cv = await import("@/lib/cv/service");
    const q = await import("@/db/queries/onboarding");
    const { buildPdf, MIME_PDF } = await import("@/lib/cv/test-fixtures");
    const u = await newUser("cv");

    const refused = await cv.submitCv(u.id, { bytes: buildPdf(), mime: MIME_PDF, consent: false });
    expect(refused).toMatchObject({ ok: false, errors: { cvc: cv.CV_CONSENT_MESSAGE } });
    expect((await cv.getCvView(u.id)).status).toBe("none");
    expect((await q.getLatestConsents(u.id)).cv_analysis).toBeUndefined();

    const bad = await cv.submitCv(u.id, { bytes: new TextEncoder().encode("pas un pdf"), mime: "text/plain", consent: true });
    expect(bad).toMatchObject({ ok: false, errors: { cv: expect.stringContaining("PDF et DOCX") } });

    const ok = await cv.submitCv(u.id, { bytes: buildPdf(), mime: MIME_PDF, consent: true, knownNames: ["Léa"] });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    expect(ok.data.status).toBe("analyzed");
    expect(ok.data.skills.map((s) => s.label)).toContain("Prospection");
    expect(ok.data.skills.find((s) => s.label === "Excel")?.kind).toBe("tool");
    expect(JSON.stringify(ok.data)).not.toMatch(/Marchetti|exemple\.invalid|Lilas/);
    expect((await q.getLatestConsents(u.id)).cv_analysis).toBe(true);

    // corriger, refuser les coordonnées, supprimer un élément, ajouter
    const skill = ok.data.skills[0];
    expect((await cv.editCvItem(u.id, "skill", skill.id, { label: "Négociation B2B", kind: "skill" })).ok).toBe(true);
    expect(await cv.editCvItem(u.id, "skill", skill.id, { label: "moi@exemple.invalid", kind: "skill" })).toMatchObject({ ok: false });
    const del = await cv.removeCvItem(u.id, "skill", skill.id);
    expect(del.ok && del.data.skills.some((s) => s.id === skill.id)).toBe(false);
    const added = await cv.addSkill(u.id, { label: "Veille", kind: "skill" });
    expect(added.ok && added.data.skills.some((s) => s.label === "Veille")).toBe(true);

    const wiped = await cv.removeCv(u.id);
    expect(wiped.ok && wiped.data).toEqual({ status: "none", skills: [], languages: [], education: [], experiences: [] });
  });

  it("isolation : un utilisateur ne lit, ne modifie ni ne supprime les données d'un autre", async () => {
    const cv = await import("@/lib/cv/service");
    const q = await import("@/db/queries/onboarding");
    const s = await import("@/lib/onboarding/service");
    const { buildPdf, MIME_PDF } = await import("@/lib/cv/test-fixtures");
    const a = await newUser("isoA");
    const b = await newUser("isoB");

    await s.submitConsents(a.id, { cgu: true, profil: true, newsletterBeta: false });
    await s.submitSearch(a.id, search);
    const resA = await cv.submitCv(a.id, { bytes: buildPdf(), mime: MIME_PDF, consent: true });
    if (!resA.ok) throw new Error("setup");
    const itemOfA = resA.data.skills[0];

    // B ne voit rien de A
    expect(await q.getSearchProfile(b.id)).toBeNull();
    expect((await q.getOnboardingState(b.id)).progress.consentsOk).toBe(false);
    expect(await cv.getCvView(b.id)).toMatchObject({ status: "none", skills: [] });
    // B vise la ligne de A avec le bon identifiant : rien ne bouge
    expect(await cv.removeCvItem(b.id, "skill", itemOfA.id)).toMatchObject({ ok: true });
    expect(await cv.editCvItem(b.id, "skill", itemOfA.id, { label: "Piraté", kind: "skill" })).toMatchObject({ ok: false });
    await cv.removeCv(b.id);
    const after = await cv.getCvView(a.id);
    expect(after.skills.find((x) => x.id === itemOfA.id)?.label).toBe(itemOfA.label);
    expect(after.skills.length).toBe(resA.data.skills.length);
    // et la finalisation de B ne dépend pas de A
    expect((await s.submitFinal(b.id)).ok).toBe(false);
  });

  it("limite de débit : refuse au-delà du plafond, par utilisateur", async () => {
    const { enforceRateLimit, RateLimitError, LIMITS } = await import("@/lib/rate-limit");
    const a = await newUser("rlA");
    const b = await newUser("rlB");
    const now = Date.now();
    for (let i = 0; i < LIMITS.cv_upload.max; i++) await enforceRateLimit(a.id, "cv_upload", now);
    await expect(enforceRateLimit(a.id, "cv_upload", now)).rejects.toBeInstanceOf(RateLimitError);
    await expect(enforceRateLimit(b.id, "cv_upload", now)).resolves.toBeUndefined(); // B n'est pas touché
    await expect(enforceRateLimit(a.id, "cv_upload", now + LIMITS.cv_upload.windowSec * 1000)).resolves.toBeUndefined(); // fenêtre suivante
  });

  it("export et suppression de compte couvrent les nouvelles données", async () => {
    const s = await import("@/lib/onboarding/service");
    const cv = await import("@/lib/cv/service");
    const { loadUserData } = await import("@/db/queries/export");
    const { deleteUserByClerkId } = await import("@/db/queries/users");
    const { exportMyDataWith } = await import("@/lib/account/export");
    const { buildPdf, MIME_PDF } = await import("@/lib/cv/test-fixtures");
    const { getDb } = await import("@/db");
    const t = await import("@/db/schema");
    const u = await newUser("export");

    await s.submitConsents(u.id, { cgu: true, profil: true, newsletterBeta: true });
    await s.submitSearch(u.id, search);
    await s.submitZone(u.id, { locations: [{ place: "Dijon", radiusKm: 30 }], sectors: ["Commerce"] }, dijon);
    await cv.submitCv(u.id, { bytes: buildPdf(), mime: MIME_PDF, consent: true });
    await s.submitFinal(u.id);
    const { enforceRateLimit } = await import("@/lib/rate-limit");
    await enforceRateLimit(u.id, "city_search");

    const out: Record<string, any> = await exportMyDataWith({ getUser: async () => u, loadData: loadUserData, audit: async () => {} });
    const json = JSON.stringify(out);
    expect(out.searchProfile).toMatchObject({ city: "Dijon", postcode: "21000", sectors: ["Commerce"], locations: [expect.objectContaining({ city: "Dijon", radiusKm: 30 })] });
    expect(out.consents.length).toBe(4); // cgu, profil, newsletter_beta, cv_analysis
    expect(out.cv.skills.some((x: { kind: string }) => x.kind === "tool")).toBe(true);
    expect(out.cv.education.length).toBeGreaterThan(0);
    expect(out.cv.languages.length).toBeGreaterThan(0);
    expect(out.cv.experiences.length).toBeGreaterThan(0);
    expect(json).not.toMatch(/Marchetti|storageKey/);

    expect(await deleteUserByClerkId(u.clerkUserId)).toBe(true);
    const [{ n: orphanLocations }] = await getDb().select({ n: sql<number>`count(*)::int` }).from(t.searchLocations).where(sql`${t.searchLocations.city} = 'Dijon' and ${t.searchLocations.searchProfileId} not in (select id from search_profiles)`);
    expect(orphanLocations).toBe(0);
    for (const [name, table] of Object.entries({
      searchProfiles: t.searchProfiles, consents: t.consents, permissions: t.permissions, cvDocuments: t.cvDocuments,
      cvSkills: t.cvSkills, cvLanguages: t.cvLanguages, cvEducation: t.cvEducation, cvExperiences: t.cvExperiences, rateLimits: t.rateLimits,
    })) {
      expect(await getDb().select().from(table).where(eq((table as typeof t.consents).userId, u.id)), name).toHaveLength(0);
    }
  });
});
