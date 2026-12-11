import { lt } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits, waitlist } from "@/db/schema";
import { RETENTION_MONTHS } from "@/lib/constants/legal";

// Pas de cache : la purge doit s'exécuter à chaque appel.
export const dynamic = "force-dynamic";
// Le driver Neon et process.env demandent le runtime Node.
export const runtime = "nodejs";

/**
 * Purge hebdomadaire (cron Vercel) : supprime les inscrits dont le consentement
 * date de plus de RETENTION_MONTHS mois, comme promis dans la politique de confidentialité.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;

  // Sans secret configuré, n'importe qui pourrait déclencher la purge : on refuse de tourner.
  if (!secret) {
    return Response.json(
      { error: "CRON_SECRET n'est pas configuré : purge désactivée." },
      { status: 500 },
    );
  }

  // Vercel envoie automatiquement ce en-tête aux crons quand CRON_SECRET est défini.
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Non autorisé." }, { status: 401 });
  }

  // Date seuil calculée en JS (setMonth gère les fins de mois et les années).
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - RETENTION_MONTHS);

  // On ne récupère que les identifiants : jamais d'adresses email en mémoire, ni dans les logs.
  const deleted = await getDb()
    .delete(waitlist)
    .where(lt(waitlist.consentAt, cutoff))
    .returning({ id: waitlist.id });

  // Compteurs de limite de débit : une fenêtre dure au plus une heure, au-delà d'un jour ils ne servent plus.
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000);
  const staleCounters = await getDb().delete(rateLimits).where(lt(rateLimits.windowStart, dayAgo)).returning({ hits: rateLimits.hits });

  return Response.json({ deleted: deleted.length, staleCounters: staleCounters.length });
}
