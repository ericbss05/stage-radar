import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { consents, permissions, searchLocations, searchProfileJobs, searchProfiles, users } from "@/db/schema";
import { LEGAL_VERSION } from "@/lib/constants/legal";
import { familyOf, POSTES } from "@/lib/onboarding/catalog";
import type { OnboardingProgress } from "@/lib/onboarding/steps";
import type { SearchInput } from "@/lib/onboarding/schemas";

// Toutes les fonctions prennent `userId` (l'identifiant de la base, issu de getCurrentUser) et le mettent
// dans chaque requête : aucune ne reçoit d'identifiant venu du navigateur.

type ConsentType = (typeof consents.$inferInsert)["type"];

/** Dernière décision connue pour chaque type de consentement. */
export async function getLatestConsents(userId: string): Promise<Partial<Record<ConsentType, boolean>>> {
  const rows = await getDb()
    .select({ type: consents.type, granted: consents.granted })
    .from(consents)
    .where(eq(consents.userId, userId))
    .orderBy(desc(consents.createdAt), desc(consents.id));
  const latest: Partial<Record<ConsentType, boolean>> = {};
  for (const r of rows) latest[r.type] ??= r.granted; // le premier rencontré est le plus récent
  return latest;
}

/**
 * Enregistre une décision par consentement SEULEMENT si elle change (historique propre : pas une ligne par clic
 * sur « Continuer »). Aucune adresse IP, aucun agent navigateur : type, décision, version du texte, horodatage.
 */
export async function recordConsents(userId: string, wanted: Partial<Record<ConsentType, boolean>>): Promise<number> {
  const latest = await getLatestConsents(userId);
  const rows = (Object.entries(wanted) as [ConsentType, boolean][])
    // Un refus jamais exprimé n'est pas une décision à archiver (minimisation) ; un retrait, si.
    .filter(([type, granted]) => (latest[type] === undefined ? granted : latest[type] !== granted))
    .map(([type, granted]) => ({ userId, type, granted, textVersion: LEGAL_VERSION }));
  if (rows.length) await getDb().insert(consents).values(rows);
  return rows.length;
}

export async function getSearchProfile(userId: string) {
  const db = getDb();
  const [profile] = await db.select().from(searchProfiles).where(eq(searchProfiles.userId, userId)).limit(1);
  if (!profile) return null;
  const jobs = await db
    .select({ jobRef: searchProfileJobs.jobRef, label: searchProfileJobs.label, position: searchProfileJobs.position })
    .from(searchProfileJobs)
    .where(eq(searchProfileJobs.searchProfileId, profile.id))
    .orderBy(asc(searchProfileJobs.position));
  const locations = await db
    .select({ city: searchLocations.city, postcode: searchLocations.postcode, citycode: searchLocations.citycode, lat: searchLocations.lat, lng: searchLocations.lng, radiusKm: searchLocations.radiusKm, position: searchLocations.position })
    .from(searchLocations)
    .where(eq(searchLocations.searchProfileId, profile.id))
    .orderBy(asc(searchLocations.position));
  return { ...profile, jobs, locations };
}

/** Étape 2. Crée le profil si besoin (ville vide en attendant l'étape 3), puis remplace les postes. */
export async function saveSearch(userId: string, input: SearchInput) {
  const db = getDb();
  // `city` et `radius_km` sont NOT NULL dans le schéma : valeurs d'attente, que l'étape 3 remplace
  // (« ville vide » = zone pas encore choisie, voir getProgress).
  const [profile] = await db
    .insert(searchProfiles)
    .values({ userId, kind: input.kind, durationMonths: input.durationMonths, startDate: input.startDate, city: "", radiusKm: 30 })
    .onConflictDoUpdate({
      target: searchProfiles.userId,
      set: { kind: input.kind, durationMonths: input.durationMonths, startDate: input.startDate },
    })
    .returning({ id: searchProfiles.id });
  // batch = une seule transaction côté Neon : on n'efface pas les anciens postes sans écrire les nouveaux.
  await db.batch([
    db.delete(searchProfileJobs).where(eq(searchProfileJobs.searchProfileId, profile.id)),
    db.insert(searchProfileJobs).values(
      input.jobs.map((jobRef, i) => ({
        searchProfileId: profile.id,
        jobRef,
        label: POSTES.find((p) => p.id === jobRef)?.label ?? jobRef,
        family: familyOf(jobRef),
        position: i + 1,
      })),
    ),
  ]);
}

export type LocationToSave = { city: string; postcode: string; citycode: string; lat: number; lng: number; radiusKm: number };

/**
 * Étape 3. Exige l'étape 2 (le profil existe). Remplace TOUTES les localisations en une transaction (db.batch),
 * et recopie la n° 1 dans les colonnes historiques de `search_profiles`. Renvoie false sans profil.
 */
export async function saveLocations(userId: string, locations: LocationToSave[], sectors: string[]): Promise<boolean> {
  const db = getDb();
  const [profile] = await db.select({ id: searchProfiles.id }).from(searchProfiles).where(eq(searchProfiles.userId, userId)).limit(1);
  if (!profile || locations.length === 0) return false;
  const main = locations[0];
  await db.batch([
    db.delete(searchLocations).where(eq(searchLocations.searchProfileId, profile.id)),
    db.insert(searchLocations).values(locations.map((l, i) => ({ ...l, searchProfileId: profile.id, position: i + 1 }))),
    db
      .update(searchProfiles)
      .set({ city: main.city, postcode: main.postcode, lat: main.lat, lng: main.lng, radiusKm: main.radiusKm, sectors })
      .where(eq(searchProfiles.id, profile.id)),
  ]);
  return true;
}

export function progressFrom(
  latest: Partial<Record<ConsentType, boolean>>,
  profile: Awaited<ReturnType<typeof getSearchProfile>>,
): OnboardingProgress {
  return {
    consentsOk: latest.cgu === true && latest.profil === true,
    searchOk: !!profile && !!profile.startDate && profile.durationMonths !== null && profile.jobs.length > 0,
    zoneOk: !!profile && profile.locations.length > 0,
  };
}

export async function getOnboardingState(userId: string) {
  const [latest, profile] = await Promise.all([getLatestConsents(userId), getSearchProfile(userId)]);
  return { latest, profile, progress: progressFrom(latest, profile) };
}

export class IncompleteOnboardingError extends Error {
  constructor(public missing: string[]) {
    super("Onboarding incomplet.");
    this.name = "IncompleteOnboardingError";
  }
}

/**
 * Validation finale. Vérifie que 1 à 3 sont bien en base (le serveur ne croit pas le navigateur), puis écrit
 * en UNE transaction (db.batch) : la ligne de permissions (tout à « non » par défaut) et `onboarding_completed_at`.
 * Idempotent : un second appel ne change pas la date d'origine.
 */
export async function completeOnboarding(userId: string): Promise<void> {
  const { progress } = await getOnboardingState(userId);
  const missing = [
    !progress.consentsOk && "consentements",
    !progress.searchOk && "recherche",
    !progress.zoneOk && "zone",
  ].filter(Boolean) as string[];
  if (missing.length) throw new IncompleteOnboardingError(missing);

  const db = getDb();
  await db.batch([
    db.insert(permissions).values({ userId }).onConflictDoNothing({ target: permissions.userId }),
    db
      .update(users)
      .set({ onboardingCompletedAt: sql`now()` })
      .where(and(eq(users.id, userId), isNull(users.onboardingCompletedAt))),
  ]);
}
