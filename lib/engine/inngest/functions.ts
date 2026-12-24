import { eq } from "drizzle-orm";
import { RetryAfterError } from "inngest";
import { getDb } from "@/db";
import { radarUnits } from "@/db/schema";
import { deepInfraModel } from "../enrich/describe";
import { createFirecrawl } from "../enrich/firecrawl";
import { createPlaces } from "../enrich/places";
import { createRobotsChecker } from "../enrich/robots";
import { r2Storage } from "../enrich/storage";
import { RateLimitedError } from "../http";
import { fetchUnit, planRadar, type FetchJob, type Sources } from "../pipeline/discover";
import { enrichCompany, type Run } from "../pipeline/enrich";
import { purge, refreshActive } from "../pipeline/maintenance";
import { expandRadar, parisDay, previewSelection, rankRadar } from "../pipeline/rank";
import { createAddressGeocoder } from "../sources/ban-address";
import { createLba } from "../sources/lba";
import { createLbb } from "../sources/lbb";
import { createSirene } from "../sources/sirene";
import type { Source } from "../types";
import { inngest } from "./client";
import { enrichEvents, fetchEvents } from "./events";

let sources: Sources | undefined; // jeton OAuth LBB gardé entre deux exécutions de la même instance
const getSources = () => (sources ??= { sirene: createSirene(), lbb: createLbb(), lba: createLba(), geocode: createAddressGeocoder() });

const planRadarFn = inngest.createFunction(
  { id: "plan-radar", triggers: [{ event: "radar/created" }, { event: "radar/updated" }], concurrency: [{ key: "event.data.userId", limit: 1 }], debounce: { key: "event.data.userId", period: "10s" } },
  async ({ event, step }) => {
    const plan = await step.run("plan", () => planRadar(getDb(), event.data.userId));
    if (!plan) return { skipped: "incomplete-profile" };
    if (plan.jobs.length) await step.sendEvent("fetch", fetchEvents(plan.jobs));
    // Unités déjà fraîches : la liste peut être classée tout de suite.
    await step.sendEvent("rank", { name: "radar/rank.requested", data: { radarId: plan.radarId } });
    return { units: plan.units, jobs: plan.jobs.length };
  },
);

/** Une exécution = un appel d'API : le throttle borne donc le débit réel de la clé. */
function fetchUnitFn(source: Source, throttle: { limit: number; period: "1s" | "1m" }) {
  return inngest.createFunction(
    {
      id: `fetch-unit-${source}`,
      triggers: [{ event: "unit/fetch.requested", if: `event.data.source == '${source}'` }],
      throttle,
      concurrency: [{ key: "event.data.unitKey", limit: 1 }],
      idempotency: "event.data.dedupeId",
      retries: 4,
    },
    async ({ event, step }) => {
      const out = await step.run("fetch", async () => {
        try {
          return await fetchUnit(getDb(), getSources(), event.data as FetchJob);
        } catch (e) {
          if (e instanceof RateLimitedError) throw new RetryAfterError(e.message, e.retryAfterSec * 1000);
          throw e;
        }
      });
      if (out.next.length) await step.sendEvent("next", fetchEvents(out.next));
      if (out.fetched) await step.sendEvent("done", { name: "unit/fetched", data: { unitKey: out.fetched } });
      // Une vérification fait apparaître de nouvelles fiches : les radars concernés sont ceux des unités d'origine.
      if (event.data.sirets) await step.sendEvent("verified", { name: "establishments/verified", data: { sirets: event.data.sirets } });
      return { skipped: out.skipped };
    },
  );
}

const notifyRadarsFn = inngest.createFunction(
  { id: "notify-radars", triggers: [{ event: "unit/fetched" }, { event: "establishments/verified" }] },
  async ({ event, step }) => {
    const ids = await step.run("radars", async () => {
      const db = getDb();
      const { inArray } = await import("drizzle-orm");
      const { unitResults } = await import("@/db/schema");
      const rows = event.data.unitKey
        ? await db.selectDistinct({ id: radarUnits.radarId }).from(radarUnits).where(eq(radarUnits.unitKey, event.data.unitKey))
        : await db.selectDistinct({ id: radarUnits.radarId }).from(radarUnits)
            .innerJoin(unitResults, eq(unitResults.unitKey, radarUnits.unitKey)).where(inArray(unitResults.siret, event.data.sirets));
      return rows.map((r) => r.id);
    });
    if (ids.length) await step.sendEvent("rank", ids.map((radarId) => ({ name: "radar/rank.requested", data: { radarId } })));
  },
);

const rankRadarFn = inngest.createFunction(
  { id: "rank-radar", triggers: [{ event: "radar/rank.requested" }], debounce: { key: "event.data.radarId", period: "30s" }, concurrency: [{ key: "event.data.radarId", limit: 1 }] },
  async ({ event, step }) => {
    const { radarId } = event.data;
    const ranked = await step.run("rank", () => rankRadar(getDb(), radarId));
    if (!ranked) return { skipped: "unknown-radar" };
    const preview = await step.run("preview", async () => (await previewSelection(getDb(), radarId)).map((p) => p.siren));
    if (preview.length) await step.sendEvent("enrich", enrichEvents(preview, parisDay(new Date())));
    if (ranked.poolLow) await step.sendEvent("low", { name: "radar/pool.low", data: { radarId } });
    return ranked;
  },
);

const expandRadarFn = inngest.createFunction(
  { id: "expand-radar", triggers: [{ event: "radar/pool.low" }], rateLimit: { key: "event.data.radarId", limit: 1, period: "1h" } },
  async ({ event, step }) => {
    const jobs = await step.run("expand", () => expandRadar(getDb(), event.data.radarId));
    if (jobs.length) await step.sendEvent("fetch", fetchEvents(jobs));
    return { jobs: jobs.length };
  },
);

const enrichCompanyFn = inngest.createFunction(
  // Concurrence = requêtes simultanées de l'offre Firecrawl gratuite.
  { id: "enrich-company", triggers: [{ event: "company/enrich.requested" }], concurrency: [{ limit: 2 }], idempotency: "event.data.dedupeId", retries: 2 },
  async ({ event, step }) => {
    const deps = { firecrawl: createFirecrawl(), places: createPlaces(), robots: createRobotsChecker(), model: deepInfraModel, storage: r2Storage() };
    const run = ((id, fn) => step.run(id, fn)) as Run;
    return { status: await enrichCompany(getDb(), deps, event.data.siren, new Date(), run) };
  },
);

const refreshActiveFn = inngest.createFunction(
  { id: "refresh-active", triggers: [{ cron: "0 2 * * *" }] },
  async ({ step }) => {
    const { jobs, radarIds } = await step.run("stale", () => refreshActive(getDb()));
    if (jobs.length) await step.sendEvent("fetch", fetchEvents(jobs));
    // Reclassement : prépare l'enrichissement de la sélection du lendemain.
    if (radarIds.length) await step.sendEvent("rank", radarIds.map((radarId) => ({ name: "radar/rank.requested", data: { radarId } })));
    return { jobs: jobs.length, radars: radarIds.length };
  },
);

const purgeFn = inngest.createFunction(
  { id: "purge-engine", triggers: [{ cron: "0 4 * * *" }] },
  async ({ step }) => step.run("purge", () => purge(getDb(), r2Storage())),
);

export const functions = [
  planRadarFn,
  fetchUnitFn("sirene", { limit: 25, period: "1m" }),
  fetchUnitFn("lbb", { limit: 1, period: "1s" }),
  fetchUnitFn("lba", { limit: 50, period: "1m" }),
  notifyRadarsFn,
  rankRadarFn,
  expandRadarFn,
  enrichCompanyFn,
  refreshActiveFn,
  purgeFn,
];
