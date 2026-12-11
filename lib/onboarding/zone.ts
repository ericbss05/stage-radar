import { defaultGeocoder, GeocoderUnavailableError, type Geocoder, type Place } from "@/lib/geo";

export const ZONE_MESSAGES = {
  notFound: "Nous n’avons pas trouvé cette commune. Vérifie l’orthographe ou essaie avec le code postal.",
  unavailable: "Le service de recherche de villes ne répond pas pour le moment. Réessaie dans un instant.",
} as const;

/**
 * Saisie libre → une commune. Si l'étudiant a choisi une suggestion (code INSEE), on la retrouve
 * dans la réponse du service ; sinon on prend le premier résultat.
 * Les coordonnées renvoyées sont celles du CENTRE de la commune, déjà arrondies par le géocodeur.
 */
export async function resolvePlace(
  input: { place: string; citycode?: string },
  geocoder: Geocoder = defaultGeocoder,
): Promise<{ ok: true; place: Place } | { ok: false; error: string }> {
  const query = input.place.trim();
  if (query.length < 3) return { ok: false, error: ZONE_MESSAGES.notFound }; // le service exige 3 caractères
  try {
    const places = await geocoder.searchPlaces(query, 5);
    const place = (input.citycode && places.find((p) => p.citycode === input.citycode)) || places[0];
    return place ? { ok: true, place } : { ok: false, error: ZONE_MESSAGES.notFound };
  } catch (e) {
    if (e instanceof GeocoderUnavailableError) return { ok: false, error: ZONE_MESSAGES.unavailable };
    throw e;
  }
}
