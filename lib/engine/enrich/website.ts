import { ascii } from "@/lib/onboarding/catalog";
import type { Firecrawl, Page } from "./firecrawl";
import type { PlacesSearch } from "./places";
import { domainOf, isPublicHttpUrl, normalizeSiteUrl } from "./url";
import { evaluateCandidate, isDirectory, type CompanyIdentity } from "./verify";

export type Method = "cache" | "lba" | "firecrawl" | "google_places";
export type WebsiteResult = {
  status: "found" | "ambiguous" | "not_found" | "blocked_robots";
  method: Exclude<Method, "cache"> | null;
  url: string | null;
  placeId: string | null;
  evidence: { proofs: string[]; points: number; checkedUrls: string[] } | null;
  /** Pages lues pendant la vérification : réutilisées pour la description (pas de double dépense). */
  home: Page | null;
  secondary: Page | null;
};

export type ReadDeps = {
  firecrawl: Firecrawl;
  places: PlacesSearch;
  robots: (url: string) => Promise<boolean>;
  /** Réserve le budget avant l'appel ; lève BudgetExceededError. */
  spend: (provider: "firecrawl" | "google_places", units: number) => Promise<void>;
  screenshot: boolean;
};

const LEGAL = /(mentions?[-_ ]?legales?|legal[-_ ]?notice|\/legal\b)/;
const ABOUT = /(a[-_]?propos|qui[-_]?sommes|about|carrieres?|recrutement|nous[-_]?rejoindre|entreprise)/;

/** Page secondaire parmi les liens du MÊME domaine : mentions légales d'abord. */
export function pickSecondary(home: Page): { url: string; legal: boolean } | null {
  const same = home.links.filter((l) => isPublicHttpUrl(l) && domainOf(l) === domainOf(home.url) && !/equipe|team/.test(ascii(l)));
  const legal = same.find((l) => LEGAL.test(ascii(l)));
  if (legal) return { url: legal, legal: true };
  const about = same.find((l) => ABOUT.test(ascii(new URL(l).pathname)));
  return about ? { url: about, legal: false } : null;
}

export async function readPage(deps: ReadDeps, url: string, home: boolean): Promise<Page | null> {
  if (!(await deps.robots(url))) return null;
  await deps.spend("firecrawl", 1);
  const page = await deps.firecrawl.scrape(url, { home, screenshot: home && deps.screenshot });
  return page.ok ? page : null;
}

/** §9 : LBA, puis recherche Firecrawl, puis Google Places ; chaque candidat est lu et vérifié. */
export async function findWebsite(
  deps: ReadDeps,
  company: CompanyIdentity & { address: string | null; lat: number | null; lng: number | null; lbaWebsite: string | null; placeId: string | null },
): Promise<WebsiteResult> {
  const tried = new Set<string>();
  let ambiguous: WebsiteResult["evidence"] = null;
  let blocked = false;
  let placeId = company.placeId;

  async function check(raw: string | null | undefined, method: WebsiteResult["method"]): Promise<WebsiteResult | null> {
    const url = normalizeSiteUrl(raw);
    if (!url || isDirectory(url) || tried.has(domainOf(url))) return null;
    tried.add(domainOf(url));
    const root = new URL("/", url).toString();
    if (!(await deps.robots(root))) { blocked = true; return null; }
    const home = await readPage(deps, root, true);
    if (!home) return null;
    const next = pickSecondary(home);
    // SIREN cherché dans les mentions légales ; l'accueil ne compte que s'il n'y a pas de page dédiée (pied de page).
    let secondary = next?.legal ? await readPage(deps, next.url, false) : null;
    const evaluation = evaluateCandidate(root, secondary ? secondary.markdown : home.markdown, company);
    const evidence = { proofs: evaluation.proofs, points: evaluation.points, checkedUrls: [home.url, ...(secondary ? [secondary.url] : [])] };
    if (evaluation.status !== "found") {
      if (evaluation.status === "ambiguous") ambiguous ??= evidence;
      return null;
    }
    if (!secondary && next) secondary = await readPage(deps, next.url, false);
    return { status: "found", method, url: root, placeId, evidence, home, secondary };
  }

  const fromLba = await check(company.lbaWebsite, "lba");
  if (fromLba) return fromLba;

  await deps.spend("firecrawl", 2);
  const results = await deps.firecrawl.search(`${company.enseigne ?? company.name} ${company.city ?? ""}`.trim());
  for (const url of results.filter((u) => isPublicHttpUrl(u) && !isDirectory(u)).slice(0, 3)) {
    const found = await check(url, "firecrawl");
    if (found) return found;
  }

  await deps.spend("google_places", 1);
  const places = await deps.places({
    textQuery: [company.name, company.address, company.postcode, company.city].filter(Boolean).join(", "), lat: company.lat, lng: company.lng,
  });
  for (const place of places.slice(0, 2)) {
    placeId = place.id;
    const found = await check(place.websiteUri, "google_places");
    if (found) return found;
  }
  // place_id (seule donnée Google durable) conservé même sans site validé ; aucune URL Google non vérifiée n'est gardée.
  return {
    status: ambiguous ? "ambiguous" : blocked ? "blocked_robots" : "not_found", method: null, url: null,
    placeId: places[0]?.id ?? company.placeId, evidence: ambiguous, home: null, secondary: null,
  };
}
