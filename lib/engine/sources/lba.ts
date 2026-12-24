import { z } from "zod";
import { isLbaEnabled, LBA_SATURATION } from "../config";
import { requestJson, requireEnv, type Fetch } from "../http";
import type { SourceSignal } from "../types";

const BASE = "https://api.apprentissage.beta.gouv.fr/api";

/** Sous-ensemble du schéma OpenAPI public. Ni contact ni URL de candidature ne sont lus. */
const item = z.object({
  workplace: z.object({
    siret: z.string().nullable(),
    brand: z.string().nullable(),
    website: z.string().nullable(),
    location: z.object({ geopoint: z.object({ coordinates: z.tuple([z.number(), z.number()]) }).nullish() }).nullish(),
  }),
});
const searchSchema = z.object({ jobs: z.array(item), recruiters: z.array(item) });

export type LbaParams = { rome: string; lat: number; lng: number; radiusKm: number; diplomaLevel?: 6 | 7 };
export type LbaResult = { signals: SourceSignal[]; total: number; saturated: boolean };

export class LbaDisabledError extends Error {
  constructor() {
    super("La bonne alternance est désactivée (ENABLE_LBA).");
    this.name = "LbaDisabledError";
  }
}

export function createLba(fetchImpl: Fetch = fetch, opts: { token?: string; enabled?: () => boolean } = {}) {
  return {
    async search(p: LbaParams): Promise<LbaResult> {
      // Deuxième verrou, au plus près du réseau : même un événement ancien ne peut pas appeler la source coupée.
      if (!(opts.enabled ?? isLbaEnabled)()) throw new LbaDisabledError();
      const q = new URLSearchParams({ latitude: String(p.lat), longitude: String(p.lng), radius: String(p.radiusKm), romes: p.rome });
      if (p.diplomaLevel) q.set("target_diploma_level", String(p.diplomaLevel));
      const json = await requestJson("lba", fetchImpl, `${BASE}/job/v1/search?${q}`, {
        headers: { Authorization: `Bearer ${opts.token ?? requireEnv("LBA_API_TOKEN")}`, Accept: "application/json" },
      });
      const data = searchSchema.parse(json);
      const bySiret = new Map<string, SourceSignal>();
      [...data.recruiters, ...data.jobs].forEach(({ workplace: w }, n) => {
        if (!w.siret || !/^\d{14}$/.test(w.siret) || bySiret.has(w.siret)) return;
        const [lng, lat] = w.location?.geopoint?.coordinates ?? [null, null];
        bySiret.set(w.siret, { siret: w.siret, source: "lba", rome: p.rome, rank: n + 1, enseigne: w.brand, website: w.website, lat, lng });
      });
      return {
        signals: [...bySiret.values()],
        total: data.recruiters.length + data.jobs.length,
        saturated: data.recruiters.length >= LBA_SATURATION || data.jobs.length >= LBA_SATURATION,
      };
    },
  };
}
export type Lba = ReturnType<typeof createLba>;
