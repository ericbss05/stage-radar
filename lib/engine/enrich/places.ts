import { z } from "zod";
import { GOOGLE_FIELD_MASK } from "../config";
import { requestJson, requireEnv, type Fetch } from "../http";

const schema = z.object({ places: z.array(z.object({ id: z.string(), websiteUri: z.string().optional() })).optional() });
export type PlacesSearch = (p: { textQuery: string; lat: number | null; lng: number | null }) => Promise<{ id: string; websiteUri?: string }[]>;

export const createPlaces = (fetchImpl: Fetch = fetch, apiKey?: string): PlacesSearch => async (p) => {
  const json = await requestJson("google_places", fetchImpl, "https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "X-Goog-Api-Key": apiKey ?? requireEnv("GOOGLE_PLACES_API_KEY"), "X-Goog-FieldMask": GOOGLE_FIELD_MASK, "Content-Type": "application/json" },
    body: JSON.stringify({
      textQuery: p.textQuery, pageSize: 5, languageCode: "fr", regionCode: "FR",
      ...(p.lat != null && p.lng != null ? { locationBias: { circle: { center: { latitude: p.lat, longitude: p.lng }, radius: 500 } } } : {}),
    }),
  });
  return schema.parse(json).places ?? [];
};
