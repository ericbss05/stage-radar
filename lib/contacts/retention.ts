/** Durées de conservation d'une adresse de décideur (voir docs/roadmap.md, points juridiques). */
export const UNUSED_CONTACT_DAYS = 30;
export const USED_CONTACT_MONTHS = 6;

/** Date d'expiration : 30 jours si l'adresse n'a pas été utilisée, 6 mois si elle l'a été sans réponse. */
export function computeContactExpiry(from: Date, used: boolean): Date {
  const d = new Date(from);
  if (used) d.setUTCMonth(d.getUTCMonth() + USED_CONTACT_MONTHS);
  else d.setUTCDate(d.getUTCDate() + UNUSED_CONTACT_DAYS);
  return d;
}
