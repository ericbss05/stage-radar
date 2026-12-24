import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { MockLanguageModelV4 } from "ai/test";
import * as schema from "@/db/schema";
import { createFirecrawl } from "../enrich/firecrawl";
import { createPlaces } from "../enrich/places";
import { createLba } from "../sources/lba";
import { createLbb } from "../sources/lbb";
import { createSirene } from "../sources/sirene";
import firecrawlFx from "./fixtures/firecrawl.json";
import lbaFx from "./fixtures/lba.json";
import lbbFx from "./fixtures/lbb.json";
import placesFx from "./fixtures/places.json";
import sireneFx from "./fixtures/sirene.json";

/** Postgres en mémoire avec les VRAIES migrations du dépôt. */
export async function testDb() {
  const db = drizzle(new PGlite(), { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db;
}
export type TestDb = Awaited<ReturnType<typeof testDb>>;

export async function seedStudent(db: TestDb, tag: string, opts: { kind?: "stage" | "alternance"; postes?: string[]; sectors?: string[]; radiusKm?: number } = {}) {
  const [u] = await db.insert(schema.users).values({ clerkUserId: `test_${tag}`, email: `${tag}@exemple.invalid` }).returning();
  const [p] = await db.insert(schema.searchProfiles).values({ userId: u.id, kind: opts.kind ?? "alternance", city: "Dijon", radiusKm: opts.radiusKm ?? 10, sectors: opts.sectors ?? ["Numérique"] }).returning();
  const postes = opts.postes ?? ["data-analyse"];
  await db.insert(schema.searchProfileJobs).values(postes.map((jobRef, i) => ({ searchProfileId: p.id, jobRef, label: jobRef, position: i + 1 })));
  await db.insert(schema.searchLocations).values({ searchProfileId: p.id, city: "Dijon", postcode: "21000", lat: 47.32, lng: 5.04, radiusKm: opts.radiusKm ?? 10, position: 1 });
  return u;
}

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });

/** Faux réseau : toute URL non prévue fait échouer le test. */
export function fakeNetwork() {
  const calls: { url: string; body: string; headers: Headers }[] = [];
  const impl = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    const body = String(init?.body ?? "");
    calls.push({ url, body, headers: new Headers(init?.headers) });
    if (url.includes("api.insee.fr")) {
      const p = new URLSearchParams(body);
      const q = p.get("q")!;
      if (q.startsWith("siret:")) {
        const all = [sireneFx.page1, sireneFx.page2, sireneFx.lookup].flatMap((x) => x.etablissements);
        return json({ header: { total: 0, curseur: "*", curseurSuivant: "*" }, etablissements: all.filter((e) => q.includes(e.siret)) });
      }
      return json(p.get("curseur") === "*" ? sireneFx.page1 : sireneFx.page2);
    }
    if (url.includes("entreprise.francetravail.fr")) return json(lbbFx.token);
    if (url.includes("labonneboite")) return json(lbbFx.search);
    if (url.includes("apprentissage.beta.gouv.fr")) return json(lbaFx);
    if (url.includes("firecrawl.dev/v2/search")) return json(firecrawlFx.search);
    if (url.includes("firecrawl.dev/v2/scrape")) return json(body.includes("mentions-legales") ? firecrawlFx.legal : firecrawlFx.home);
    if (url.includes("places.googleapis.com")) return json(placesFx);
    throw new Error(`Appel réseau non prévu : ${url}`);
  }) as typeof fetch;
  const count = (part: string) => calls.filter((c) => c.url.includes(part)).length;
  return { impl, calls, count };
}

const NOW_BEFORE_SWITCH = new Date("2026-12-24T10:00:00Z");
export function fakeSources(net: ReturnType<typeof fakeNetwork>, lbaEnabled = true, now = NOW_BEFORE_SWITCH) {
  return {
    sirene: createSirene(net.impl, "cle-fictive", () => now),
    lbb: createLbb(net.impl, { id: "id-fictif", secret: "secret-fictif" }),
    lba: createLba(net.impl, { token: "jeton-fictif", enabled: () => lbaEnabled }),
  };
}

export const profileJson = {
  resume: "Éditeur de logiciels de planification pour les hôpitaux.", activite: "Logiciels hospitaliers", offres: ["Logiciel de planification"],
  clients: "B2B", mots_cles: ["planification"], technologies: ["Java"], page_carrieres: null, signaux_recrutement: ["mention_stage"], confiance: 0.8,
  preuves: [
    { champ: "resume", citation: "logiciels de planification pour les hôpitaux" },
    { champ: "offres", citation: "Nous développons des logiciels de planification" },
    { champ: "clients", citation: "pour les hôpitaux" },
    { champ: "signaux_recrutement", citation: "nous recrutons des stagiaires" },
  ],
};

export const mockModel = (output: unknown = profileJson) => {
  const model = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text", text: JSON.stringify(output) }],
      finishReason: { unified: "stop", raw: "stop" },
      usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } },
      warnings: [],
    }),
  });
  return model;
};

export const fakeEnrichDeps = (net: ReturnType<typeof fakeNetwork>, model = mockModel()) => ({
  firecrawl: createFirecrawl(net.impl, "cle-fictive"),
  places: createPlaces(net.impl, "cle-fictive"),
  robots: async () => true,
  model: () => model,
  storage: null,
});
