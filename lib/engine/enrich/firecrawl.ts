import { z } from "zod";
import { requestJson, requireEnv, type Fetch } from "../http";

const BASE = "https://api.firecrawl.dev/v2";
const scrapeSchema = z.object({
  data: z.object({
    markdown: z.string().nullish(),
    links: z.array(z.string()).nullish(),
    screenshot: z.string().nullish(),
    metadata: z.object({ statusCode: z.number().nullish() }).nullish(),
  }),
});
const searchSchema = z.object({ data: z.object({ web: z.array(z.object({ url: z.string() })).nullish() }) });

export type Page = { url: string; markdown: string; links: string[]; screenshotUrl: string | null; ok: boolean };

export interface Firecrawl {
  scrape(url: string, opts: { home: boolean; screenshot: boolean }): Promise<Page>;
  search(query: string): Promise<string[]>;
}

export function createFirecrawl(fetchImpl: Fetch = fetch, apiKey?: string): Firecrawl {
  const post = (path: string, body: unknown) =>
    requestJson("firecrawl", fetchImpl, `${BASE}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey ?? requireEnv("FIRECRAWL_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  return {
    async scrape(url, opts) {
      const formats: unknown[] = ["markdown"];
      if (opts.home) formats.push("links");
      if (opts.screenshot) formats.push({ type: "screenshot", fullPage: false, viewport: { width: 1280, height: 800 } });
      // onlyMainContent=false : le SIREN est souvent en pied de page.
      const { data } = scrapeSchema.parse(await post("/scrape", { url, formats, onlyMainContent: false }));
      return { url, markdown: data.markdown ?? "", links: data.links ?? [], screenshotUrl: data.screenshot ?? null, ok: (data.metadata?.statusCode ?? 200) < 400 };
    },
    async search(query) {
      const { data } = searchSchema.parse(await post("/search", { query, limit: 5, country: "FR" }));
      return (data.web ?? []).map((r) => r.url);
    },
  };
}
