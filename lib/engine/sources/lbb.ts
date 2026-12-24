import { z } from "zod";
import { LBB_PAGE_SIZE } from "../config";
import { ApiError, requestJson, requireEnv, type Fetch } from "../http";
import type { SourceSignal } from "../types";

const TOKEN_URL = "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire";
const BASE = "https://api.francetravail.io/partenaire/labonneboite/v2";
const SCOPE = "api_labonneboitev2 search office";

const tokenSchema = z.object({ access_token: z.string(), expires_in: z.number() });
/** Noms de champs : §3.2 du dossier. Le nom du tableau (`items`) est à vérifier sur une réponse réelle. */
const searchSchema = z.object({
  hits: z.number(),
  items: z.array(z.object({
    siret: z.string(),
    office_name: z.string().nullish(),
    company_name: z.string().nullish(),
    hiring_potential: z.number(),
    location: z.object({ lat: z.number(), lon: z.number() }).nullish(),
  })),
});

export type LbbPage = { signals: SourceSignal[]; hits: number; nextPage: number | null };
export type LbbParams = { rome: string; lat: number; lng: number; radiusKm: number; page: number };

export function createLbb(fetchImpl: Fetch = fetch, creds?: { id: string; secret: string }, clock = () => Date.now()) {
  let token: { value: string; until: number } | null = null;

  async function getToken(): Promise<string> {
    if (token && token.until > clock()) return token.value;
    const json = await requestJson("lbb-oauth", fetchImpl, TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: creds?.id ?? requireEnv("LBB_CLIENT_ID"),
        client_secret: creds?.secret ?? requireEnv("LBB_CLIENT_SECRET"),
        scope: SCOPE,
      }).toString(),
    });
    const t = tokenSchema.parse(json);
    token = { value: t.access_token, until: clock() + (t.expires_in - 60) * 1000 };
    return token.value;
  }

  return {
    getToken,
    async search(p: LbbParams): Promise<LbbPage> {
      const url = `${BASE}/recherche?${new URLSearchParams({
        rome: p.rome, latitude: String(p.lat), longitude: String(p.lng), distance: String(p.radiusKm),
        page: String(p.page), page_size: String(LBB_PAGE_SIZE), sort_by: "hiring_potential", sort_direction: "desc",
      })}`;
      const call = async () => requestJson("lbb", fetchImpl, url, { headers: { Authorization: `Bearer ${await getToken()}`, Accept: "application/json" } });
      let json: unknown;
      try {
        json = await call();
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 401)) throw e;
        token = null; // jeton révoqué : une seule nouvelle tentative
        json = await call();
      }
      const data = searchSchema.parse(json);
      return {
        hits: data.hits,
        nextPage: data.items.length > 0 && p.page * LBB_PAGE_SIZE < data.hits ? p.page + 1 : null,
        signals: data.items.map((i, n) => ({
          siret: i.siret, source: "lbb" as const, rome: p.rome, rank: (p.page - 1) * LBB_PAGE_SIZE + n + 1,
          hiringPotential: Math.max(0, Math.min(100, i.hiring_potential)),
          enseigne: i.office_name ?? null, lat: i.location?.lat ?? null, lng: i.location?.lon ?? null,
        })),
      };
    },
  };
}
export type Lbb = ReturnType<typeof createLbb>;
