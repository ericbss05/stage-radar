import { z } from "zod";
import { DUREES, MAX_POSTES, POSTE_IDS, RADIUS_MAX, RADIUS_MIN, RADIUS_STEP, SECTEURS } from "./catalog";

// Schémas partagés : le navigateur les utilise pour le confort (messages immédiats),
// le serveur les rejoue TOUJOURS (c'est lui qui fait foi). Messages repris de la maquette.

/** Date du jour au format AAAA-MM-JJ (fuseau de Paris : « aujourd'hui » pour l'étudiant). */
export const todayIso = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(now);

const bool = z.boolean();

export const consentsSchema = z.object({
  cgu: bool.refine((v) => v, "Pour continuer, accepte les conditions d’utilisation et la politique de confidentialité."),
  profil: bool.refine((v) => v, "Sans cet accord, Stage Radar ne peut pas classer les entreprises pour toi."),
  newsletterBeta: bool,
});
export type ConsentsInput = z.infer<typeof consentsSchema>;

export const searchSchema = z.object({
  kind: z.enum(["stage", "alternance"], { error: "Choisis stage ou alternance." }),
  durationMonths: z
    .number({ error: "Choisis une durée." })
    .refine((m) => DUREES.some((d) => d.months === m), "Choisis une durée."),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choisis une date de début visée.")
    .refine((d) => !Number.isNaN(Date.parse(`${d}T12:00:00Z`)) && new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10) === d, "Choisis une date de début visée.")
    .refine((d) => d >= todayIso(), "La date de début ne peut pas être dans le passé.")
    // Garde-fou : une date absurde (an 9999) n'a aucun sens pour un stage.
    .refine((d) => d <= `${Number(todayIso().slice(0, 4)) + 3}-12-31`, "Choisis une date dans les trois prochaines années."),
  jobs: z
    .array(z.string().refine((id) => POSTE_IDS.includes(id), "Poste inconnu."))
    .min(1, "Choisis au moins un poste visé.")
    .max(MAX_POSTES, `Tu peux choisir ${MAX_POSTES} postes au maximum.`)
    .refine((a) => new Set(a).size === a.length, "Un poste ne peut être choisi qu’une fois."),
});
export type SearchInput = z.infer<typeof searchSchema>;

export const MAX_LOCATIONS = 3;

const locationSchema = z.object({
  /** Saisie libre : ville ou code postal. Le serveur la transforme en commune via la Base Adresse Nationale. */
  place: z.string().trim().min(1, "Indique une ville ou un code postal pour centrer la recherche.").max(80, "Cette saisie est trop longue."),
  /** Code INSEE de la suggestion choisie (aide à départager deux communes de même nom). */
  citycode: z.string().regex(/^\d[0-9AB]\d{3}$/).optional(),
  radiusKm: z
    .number({ error: "Choisis un rayon." })
    .int()
    .min(RADIUS_MIN, `Le rayon minimum est ${RADIUS_MIN} km.`)
    .max(RADIUS_MAX, `Le rayon maximum est ${RADIUS_MAX} km.`)
    .refine((r) => r % RADIUS_STEP === 0, "Le rayon se règle par pas de 5 km."),
});

export const zoneSchema = z.object({
  /** 1 à 3 localisations, chacune avec son rayon. */
  locations: z
    .array(locationSchema)
    .min(1, "Indique au moins une localisation.")
    .max(MAX_LOCATIONS, `Tu peux indiquer ${MAX_LOCATIONS} localisations au maximum.`),
  sectors: z
    .array(z.string().refine((s) => (SECTEURS as readonly string[]).includes(s), "Secteur inconnu."))
    .max(SECTEURS.length)
    .refine((a) => new Set(a).size === a.length, "Un secteur ne peut être choisi qu’une fois."),
});
export type ZoneInput = z.infer<typeof zoneSchema>;

/** Transforme les erreurs Zod en { champ: message } (un message par champ, le premier). */
export function fieldErrors(error: z.ZodError, deep = false): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    // deep : chemin complet (« locations.1.place ») pour les listes dont chaque ligne a ses erreurs.
    const key = (deep ? issue.path.join(".") : String(issue.path[0] ?? "")) || "form";
    out[key] ??= issue.message;
  }
  return out;
}

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; errors: Record<string, string> };
