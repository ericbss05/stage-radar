import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

config({ path: ".env.local" });

// Test d'intégration sur la base de développement (Neon) : ne tourne que si RUN_DB_TESTS=1.
// Il crée des lignes synthétiques (clerk_user_id « user_test_… ») et les supprime à la fin.
const run = process.env.RUN_DB_TESTS === "1" && process.env.NODE_ENV !== "production";

describe.skipIf(!run)("suppression d'un utilisateur (base réelle)", () => {
  it("efface tout en cascade, garde l'audit sans lien vers l'utilisateur", async () => {
    const { getDb } = await import("@/db");
    const s = await import("@/db/schema");
    const { upsertUser, deleteUserByClerkId, findUserByClerkId } = await import("@/db/queries/users");
    const { encrypt } = await import("@/lib/crypto");
    const db = getDb();
    const clerkId = `user_test_${Date.now()}`;
    const siren = String(900000000 + (Date.now() % 99999999)).padStart(9, "0");
    let companyId: string | undefined;

    try {
      const user = await upsertUser({ clerkUserId: clerkId, email: "test@example.invalid", firstName: "Test" });
      const [profile] = await db.insert(s.searchProfiles).values({ userId: user.id, kind: "stage", city: "Lyon", radiusKm: 30 }).returning();
      await db.insert(s.searchProfileJobs).values({ searchProfileId: profile.id, jobRef: "D1406", label: "Vendeur", family: "sales", position: 1 });
      await db.insert(s.consents).values({ userId: user.id, type: "cgu", granted: true, textVersion: "test" });
      await db.insert(s.permissions).values({ userId: user.id });
      await db.insert(s.cvDocuments).values({ userId: user.id });
      await db.insert(s.cvSkills).values({ userId: user.id, label: "Excel" });
      const [company] = await db.insert(s.companies).values({ siren, name: "Entreprise de test", source: "test" }).returning();
      companyId = company.id;
      const [entry] = await db.insert(s.radarEntries).values({ userId: user.id, companyId: company.id, scoreSignal: 1, scoreFit: 0.5, scoreSize: 0.5, scoreProximity: 0.5, score: 0.6 }).returning();
      await db.insert(s.contactLookups).values({ radarEntryId: entry.id, family: "sales" });
      await db.insert(s.applications).values({ userId: user.id, companyId: company.id, subject: "s", body: "b" });
      await db.insert(s.quotaUsage).values({ userId: user.id, day: "2026-01-01", lookups: 1 });
      // Cache de contact : chiffré, rattaché au SIREN (pas à l'utilisateur).
      await db.insert(s.contactsCache).values({ siren, family: "sales", outcome: "found", contactKind: "person", emailEnc: encrypt("x@example.invalid"), expiresAt: new Date() });

      expect(await deleteUserByClerkId(clerkId)).toBe(true);

      expect(await findUserByClerkId(clerkId)).toBeNull();
      for (const [name, table] of Object.entries({
        searchProfiles: s.searchProfiles, consents: s.consents, permissions: s.permissions, cvDocuments: s.cvDocuments,
        cvSkills: s.cvSkills, radarEntries: s.radarEntries, applications: s.applications, quotaUsage: s.quotaUsage,
      })) {
        const rows = await db.select().from(table).where(eq((table as typeof s.consents).userId, user.id));
        expect(rows, name).toHaveLength(0);
      }
      expect(await db.select().from(s.searchProfileJobs).where(eq(s.searchProfileJobs.searchProfileId, profile.id))).toHaveLength(0);
      expect(await db.select().from(s.contactLookups).where(eq(s.contactLookups.radarEntryId, entry.id))).toHaveLength(0);

      const audit = await db.select().from(s.auditEvents).where(eq(s.auditEvents.type, "account_deleted"));
      expect(audit.some((a) => a.userId === null)).toBe(true);
      expect(audit.some((a) => a.userId === user.id)).toBe(false);
    } finally {
      await db.delete(s.contactsCache).where(eq(s.contactsCache.siren, siren));
      if (companyId) await db.delete(s.companies).where(eq(s.companies.id, companyId));
    }
  });
});
