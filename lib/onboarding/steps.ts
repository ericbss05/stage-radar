// Quelle étape afficher ? Logique pure (testée) : l'URL propose, la base décide.

export const TOTAL_STEPS = 5;

/** Ce que la base sait déjà du parcours. */
export type OnboardingProgress = {
  consentsOk: boolean; // CGU + profil acceptés
  searchOk: boolean; // type, durée, début, au moins un poste
  zoneOk: boolean; // ville géocodée + rayon
};

/**
 * Première étape à compléter. Les étapes 1 à 3 sont obligatoires ; l'étape 4 (CV) est facultative et
 * la 5 (récapitulatif) est accessible dès que 1 à 3 sont faites. Sans trace de l'étape 4, la reprise
 * se fait donc sur 4 : l'étudiant la voit, ou la passe d'un clic.
 */
export function firstIncompleteStep(p: OnboardingProgress): number {
  if (!p.consentsOk) return 1;
  if (!p.searchOk) return 2;
  if (!p.zoneOk) return 3;
  return 4;
}

/** Plus grande étape ouverte : on ne saute pas une étape obligatoire en modifiant l'URL. */
export function maxReachableStep(p: OnboardingProgress): number {
  const first = firstIncompleteStep(p);
  return first <= 3 ? first : TOTAL_STEPS;
}

/** Étape à afficher pour `?etape=` (absent, invalide ou trop loin → repli sur la bonne étape). */
export function resolveStep(raw: string | string[] | undefined, p: OnboardingProgress): { step: number; redirect: boolean } {
  const max = maxReachableStep(p);
  const value = Array.isArray(raw) ? raw[0] : raw;
  const n = value !== undefined && /^\d$/.test(value) ? Number(value) : NaN;
  if (Number.isNaN(n)) return { step: firstIncompleteStep(p), redirect: true };
  if (n < 1) return { step: 1, redirect: true };
  if (n > max) return { step: max, redirect: true };
  return { step: n, redirect: false };
}
