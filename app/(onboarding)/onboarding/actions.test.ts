import { describe, expect, it, vi } from "vitest";

// Sans session, aucune Server Action ne touche à la base : elles répondent « session expirée ».
vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: async () => null }));
vi.mock("@/db", () => ({ getDb: () => { throw new Error("la base ne doit pas être appelée"); } }));

describe("Server Actions sans session", () => {
  it("refusent toutes, sans accès à la base", async () => {
    const a = await import("./actions");
    const fd = new FormData();
    fd.set("consent", "true");
    const results = await Promise.all([
      a.saveConsentsAction({ cgu: true, profil: true, newsletterBeta: false }),
      a.saveSearchAction({}), a.saveZoneAction({}), a.suggestPlacesAction("Dijon"), a.uploadCvAction(fd),
      a.editCvItemAction("skill", "x", {}), a.removeCvItemAction("skill", "x"), a.addCvSkillAction({}), a.removeCvAction(), a.finishOnboardingAction(),
    ]);
    for (const r of results) expect(r).toMatchObject({ ok: false, errors: { form: expect.stringContaining("session") } });
  });
});
