import type { LanguageModel } from "ai";
import { eq } from "drizzle-orm";
import { companyAnalyses } from "@/db/schema";
import { BudgetExceededError, spend, type Budgets } from "../budget";
import { DEEPINFRA_MODEL, PROMPT_VERSION, TTL } from "../config";
import { cleanMarkdown, contentHash } from "../enrich/clean";
import { checkCitations, describeCompany } from "../enrich/describe";
import { storeScreenshot, type ScreenshotStorage } from "../enrich/storage";
import { findWebsite, pickSecondary, readPage, type ReadDeps, type WebsiteResult } from "../enrich/website";
import type { Fetch } from "../http";
import type { Db } from "../store/db";
import { loadEnrichTarget, saveWebsite, setEnrichmentStatus } from "../store/sites";

export type EnrichDeps = Omit<ReadDeps, "spend" | "screenshot"> & {
  model: () => LanguageModel;
  storage: ScreenshotStorage | null;
  download?: Fetch;
  budgets?: Budgets;
};
/** `step.run` d'Inngest en production ; exécution directe dans les tests. Les retours doivent être du JSON. */
export type Run = <T>(id: string, fn: () => Promise<T>) => Promise<T>;
const direct: Run = (_id, fn) => fn();

export type EnrichStatus = "done" | "fresh" | "no_site" | "ambiguous" | "blocked_robots" | "budget_blocked" | "failed" | "unknown_company";

/** Étapes 6 et 7, partagées entre utilisateurs (clé SIREN). Un budget atteint arrête proprement. */
export async function enrichCompany(db: Db, deps: EnrichDeps, siren: string, now = new Date(), run: Run = direct): Promise<EnrichStatus> {
  const target = await loadEnrichTarget(db, siren);
  if (!target) return "unknown_company";
  if (target.analysis && target.analysis.expiresAt > now && target.analysis.version === PROMPT_VERSION) return "fresh";

  const reader: ReadDeps = { ...deps, screenshot: deps.storage !== null, spend: (provider, units) => spend(db, provider, units, now, deps.budgets) };
  const finish = async (status: EnrichStatus) => {
    await setEnrichmentStatus(db, siren, status, now);
    return status;
  };

  try {
    // Le budget épuisé est rendu comme une valeur : pas de nouvel essai Inngest.
    const site = await run("site", async (): Promise<WebsiteResult | { budget: true }> => {
      try {
        const cached = target.site;
        if (cached?.expiresAt && cached.expiresAt > now) {
          if (cached.status !== "found" || !cached.url)
            return { status: cached.status === "ambiguous" ? "ambiguous" : "not_found", method: null, url: null, placeId: cached.placeId, evidence: null, home: null, secondary: null };
          const home = await readPage(reader, cached.url, true);
          const next = home && pickSecondary(home);
          const secondary = next ? await readPage(reader, next.url, false) : null;
          return { status: home ? "found" : "blocked_robots", method: null, url: cached.url, placeId: cached.placeId, evidence: null, home, secondary };
        }
        const result = await findWebsite(reader, target.company);
        await saveWebsite(db, siren, result, now);
        return result;
      } catch (e) {
        if (e instanceof BudgetExceededError) return { budget: true };
        throw e;
      }
    });
    if ("budget" in site) return finish("budget_blocked");
    if (site.status !== "found" || !site.home) {
      return finish(site.status === "not_found" || site.status === "found" ? "no_site" : site.status);
    }
    const home = site.home;
    const pages = [home, ...(site.secondary ? [site.secondary] : [])];

    const screenshotKey = await run("capture", async () => {
      if (!deps.storage || !home.screenshotUrl) return null;
      try {
        return await storeScreenshot(deps.storage, siren, home.screenshotUrl, deps.download);
      } catch {
        return null; // une capture manquante ne bloque pas la description
      }
    });

    return await run("describe", async () => {
      const text = cleanMarkdown(pages.map((p) => p.markdown));
      const hash = contentHash(text);
      const expiresAt = new Date(now.getTime() + TTL.analysis);
      const previous = target.analysis;
      const sourceUrls = pages.map((p) => p.url);
      if (previous && previous.contentHash === hash && previous.version === PROMPT_VERSION && previous.summary) {
        await db.update(companyAnalyses)
          .set({ expiresAt, sourceUrls, screenshotKey: screenshotKey ?? previous.screenshotKey })
          .where(eq(companyAnalyses.id, previous.id));
        return finish("done");
      }
      let raw;
      try {
        raw = await describeCompany({ model: deps.model(), name: target.company.name, text, beforeAttempt: () => spend(db, "deepinfra", 1, now, deps.budgets) });
      } catch (e) {
        if (e instanceof BudgetExceededError) return finish("budget_blocked");
        throw e;
      }
      if (!raw) return finish("failed");
      const { profile, lowConfidence } = checkCitations(raw, text, home.links);
      const values = {
        siren, version: PROMPT_VERSION, summary: profile, model: DEEPINFRA_MODEL, sourceUrls, contentHash: hash,
        screenshotKey: screenshotKey ?? previous?.screenshotKey ?? null, lowConfidence, analyzedAt: now, expiresAt,
      };
      await db.insert(companyAnalyses).values(values).onConflictDoUpdate({ target: [companyAnalyses.siren, companyAnalyses.version], set: values });
      return finish("done");
    });
  } catch (e) {
    if (e instanceof BudgetExceededError) return finish("budget_blocked");
    throw e;
  }
}
