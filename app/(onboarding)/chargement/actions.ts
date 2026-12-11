"use server";

import { getOnboardingState } from "@/db/queries/onboarding";
import { getCurrentUser } from "@/lib/auth/current-user";

/**
 * Prépare le profil après la validation finale. Pour l'instant : relit ce qui est en base et confirme
 * qu'il est complet. Le classement des entreprises n'existe pas encore (phase 7) : rien d'autre n'est lancé ici.
 */
export async function prepareProfileAction(): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user?.onboardingCompletedAt) return { ok: false };
  const { progress } = await getOnboardingState(user.id);
  return { ok: progress.consentsOk && progress.searchOk && progress.zoneOk };
}
