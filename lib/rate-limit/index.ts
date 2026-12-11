import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

/** Actions limitées, avec leur plafond par fenêtre de temps. */
export const LIMITS = {
  /** Envoi d'un CV : cher (lecture + analyse) et inutile en rafale. */
  cv_upload: { max: 8, windowSec: 3600 },
  /** Recherche de ville : appelée pendant la frappe, mais jamais plus de quelques fois par seconde. */
  city_search: { max: 40, windowSec: 60 },
} as const;
export type LimitedAction = keyof typeof LIMITS;

export class RateLimitError extends Error {
  constructor(public retryAfterSec: number) {
    super("Trop de demandes.");
    this.name = "RateLimitError";
  }
}

/** Début de la fenêtre qui contient `nowMs` (fenêtres fixes alignées sur l'époque). */
export const windowStartFor = (nowMs: number, windowSec: number) =>
  new Date(Math.floor(nowMs / (windowSec * 1000)) * windowSec * 1000);

/**
 * Compte un appel et refuse au-delà du plafond. Un seul INSERT … ON CONFLICT DO UPDATE incrémente le
 * compteur de façon atomique : deux requêtes simultanées ne peuvent pas passer toutes les deux sous le plafond
 * par erreur. Fenêtre fixe (simple, explicable) plutôt que glissante : un pic à la frontière reste borné à 2× le plafond.
 */
export async function enforceRateLimit(userId: string, action: LimitedAction, nowMs = Date.now()) {
  const { max, windowSec } = LIMITS[action];
  const windowStart = windowStartFor(nowMs, windowSec);
  const [row] = await getDb()
    .insert(rateLimits)
    .values({ userId, action, windowStart, hits: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.userId, rateLimits.action, rateLimits.windowStart],
      set: { hits: sql`${rateLimits.hits} + 1` },
    })
    .returning({ hits: rateLimits.hits });
  if (row.hits > max) {
    throw new RateLimitError(Math.ceil((windowStart.getTime() + windowSec * 1000 - nowMs) / 1000));
  }
}
