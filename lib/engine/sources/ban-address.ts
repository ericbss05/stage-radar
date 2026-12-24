import { z } from "zod";
import { requestJson, type Fetch } from "../http";
import type { LatLng } from "../types";

const schema = z.object({ features: z.array(z.object({ geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }) })) });
export type AddressGeocoder = (a: { address: string | null; postcode: string | null; city: string | null }) => Promise<LatLng | null>;

/** Secours quand Sirene n'a pas de coordonnées Lambert : adresse d'ENTREPRISE, jamais celle d'un étudiant. */
export const createAddressGeocoder = (fetchImpl: Fetch = fetch): AddressGeocoder => async (a) => {
  const q = [a.address, a.postcode, a.city].filter(Boolean).join(" ").trim();
  if (q.length < 3) return null;
  try {
    const json = await requestJson("ban", fetchImpl, `https://data.geopf.fr/geocodage/search?${new URLSearchParams({ q, limit: "1" })}`);
    const c = schema.parse(json).features[0]?.geometry.coordinates;
    return c ? { lng: c[0], lat: c[1] } : null;
  } catch {
    return null;
  }
};
