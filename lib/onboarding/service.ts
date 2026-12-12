import {
  completeOnboarding, getOnboardingState, IncompleteOnboardingError, recordConsents, saveLocations, saveSearch, type LocationToSave,
} from "@/db/queries/onboarding";
import { defaultGeocoder, type Geocoder, type Place } from "@/lib/geo";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import {
  consentsSchema, fieldErrors, searchSchema, zoneSchema, type ActionResult,
} from "./schemas";
import { resolvePlace } from "./zone";

// Logique des étapes, sans dépendance à Next.js : les Server Actions (actions.ts) ne font que
// vérifier la session puis appeler ces fonctions. Elles prennent `userId` (jamais envoyé par le navigateur)
// et valident TOUJOURS l'entrée avec Zod : la validation côté navigateur n'est qu'un confort.

const RATE_MESSAGE = "Trop de demandes en peu de temps. Patiente une minute puis réessaie.";

export async function submitConsents(userId: string, raw: unknown): Promise<ActionResult> {
  const parsed = consentsSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  await recordConsents(userId, {
    cgu: true,
    profil: true,
    newsletter_beta: parsed.data.newsletterBeta,
  });
  return { ok: true, data: null };
}

export async function submitSearch(userId: string, raw: unknown): Promise<ActionResult> {
  const { progress } = await getOnboardingState(userId);
  // Les étapes se font dans l'ordre : on ne crée pas de profil sans consentement.
  if (!progress.consentsOk) return { ok: false, errors: { form: "Accepte d’abord les conditions de l’étape 1." } };
  const parsed = searchSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  await saveSearch(userId, parsed.data);
  return { ok: true, data: null };
}

export async function submitZone(userId: string, raw: unknown, geocoder: Geocoder = defaultGeocoder): Promise<ActionResult> {
  const { progress } = await getOnboardingState(userId);
  if (!progress.searchOk) return { ok: false, errors: { form: "Réponds d’abord aux questions de l’étape 2." } };
  const parsed = zoneSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error, true) };

  // Chaque localisation est résolue à part : l'erreur est rattachée à la bonne ligne du formulaire.
  const resolved: LocationToSave[] = [];
  const errors: Record<string, string> = {};
  for (const [i, loc] of parsed.data.locations.entries()) {
    try {
      await enforceRateLimit(userId, "city_search");
    } catch (e) {
      if (e instanceof RateLimitError) return { ok: false, errors: { [`locations.${i}.place`]: RATE_MESSAGE } };
      throw e;
    }
    const found = await resolvePlace(loc, geocoder);
    if (!found.ok) { errors[`locations.${i}.place`] = found.error; continue; }
    const { city, postcode, citycode, lat, lng } = found.place;
    if (resolved.some((r) => r.citycode === citycode)) { errors[`locations.${i}.place`] = "Cette commune est déjà dans ta liste."; continue; }
    resolved.push({ city, postcode, citycode, lat, lng, radiusKm: loc.radiusKm });
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  await saveLocations(userId, resolved, parsed.data.sectors);
  return { ok: true, data: null };
}

/** Suggestions pendant la frappe. Limitées en débit ; ne stockent rien. */
export async function suggestPlaces(userId: string, query: string, geocoder: Geocoder = defaultGeocoder): Promise<ActionResult<Place[]>> {
  const q = String(query ?? "").trim().slice(0, 80);
  if (q.length < 3) return { ok: true, data: [] };
  try {
    await enforceRateLimit(userId, "city_search");
  } catch (e) {
    if (e instanceof RateLimitError) return { ok: false, errors: { place: RATE_MESSAGE } };
    throw e;
  }
  const found = await resolveMany(q, geocoder);
  return found;
}

async function resolveMany(q: string, geocoder: Geocoder): Promise<ActionResult<Place[]>> {
  try {
    return { ok: true, data: await geocoder.searchPlaces(q, 5) };
  } catch {
    return { ok: false, errors: { place: "Le service de recherche de villes ne répond pas pour le moment." } };
  }
}

export async function submitFinal(userId: string): Promise<ActionResult> {
  try {
    await completeOnboarding(userId);
    return { ok: true, data: null };
  } catch (e) {
    if (e instanceof IncompleteOnboardingError) {
      return { ok: false, errors: { form: "Il manque encore des réponses obligatoires : reprends les étapes 1 à 3." } };
    }
    throw e;
  }
}
