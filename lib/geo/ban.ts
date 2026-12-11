import { z } from "zod";
import { GeocoderUnavailableError, type Geocoder, type Place } from "./types";

/**
 * Géocodage par la Base Adresse Nationale, via la Géoplateforme (API publique, sans clé).
 * L'appel part de NOTRE serveur : l'adresse IP de l'étudiant n'est jamais transmise à l'API.
 * Seule la saisie « ville ou code postal » est envoyée, restreinte aux communes (type=municipality).
 */
const BASE_URL = "https://data.geopf.fr/geocodage/search";
const TIMEOUT_MS = 4000;

const responseSchema = z.object({
  features: z.array(
    z.object({
      geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
      properties: z.object({
        city: z.string().optional(),
        name: z.string(),
        postcode: z.string().regex(/^\d{5}$/),
        citycode: z.string(),
        context: z.string().optional(),
      }),
    }),
  ),
});

/** 2 décimales ≈ 1,1 km en latitude : assez pour un rayon de recherche, trop grossier pour retrouver un domicile. */
export const roundCoord = (n: number) => Math.round(n * 100) / 100;

export function createBanGeocoder(fetchImpl: typeof fetch = fetch): Geocoder {
  return {
    async searchPlaces(query, limit = 5) {
      const q = query.trim();
      if (!q) return [];
      const url = `${BASE_URL}?${new URLSearchParams({ q, type: "municipality", limit: String(limit) })}`;
      let json: unknown;
      try {
        const res = await fetchImpl(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
        if (!res.ok) throw new GeocoderUnavailableError();
        json = await res.json();
      } catch {
        // On ne propage pas l'erreur d'origine : elle pourrait contenir l'URL, donc la saisie de l'étudiant.
        throw new GeocoderUnavailableError();
      }
      const parsed = responseSchema.safeParse(json);
      if (!parsed.success) throw new GeocoderUnavailableError();
      return parsed.data.features.map<Place>((f) => ({
        city: f.properties.city ?? f.properties.name,
        postcode: f.properties.postcode,
        citycode: f.properties.citycode,
        lng: roundCoord(f.geometry.coordinates[0]),
        lat: roundCoord(f.geometry.coordinates[1]),
        context: f.properties.context ?? "",
      }));
    },
  };
}
