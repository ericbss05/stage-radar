"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { CV_CONSENT_MESSAGE, addSkill, editCvItem, removeCv, removeCvItem, submitCv } from "@/lib/cv/service";
import type { CvView } from "@/db/queries/cv";
import { CV_MAX_BYTES } from "@/lib/cv/file";
import type { ActionResult } from "@/lib/onboarding/schemas";
import { submitConsents, submitFinal, submitSearch, submitZone, suggestPlaces } from "@/lib/onboarding/service";
import type { Place } from "@/lib/geo";

import { requestRadar } from "@/lib/engine/inngest/request-radar";

// Server Actions de l'onboarding. Règle commune : l'utilisateur vient TOUJOURS de la session (getCurrentUser),
// jamais d'un champ envoyé par le navigateur ; chaque fonction appelée n'accède qu'aux lignes de cet utilisateur.
// Les entrées sont de type `unknown` : elles sont validées avec Zod côté serveur, quoi que dise le client.

const NO_SESSION = { ok: false, errors: { form: "Ta session a expiré. Reconnecte-toi pour continuer." } } as const;

export async function saveConsentsAction(raw: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  return user ? submitConsents(user.id, raw) : NO_SESSION;
}

export async function saveSearchAction(raw: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  return user ? submitSearch(user.id, raw) : NO_SESSION;
}

export async function saveZoneAction(raw: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  return user ? submitZone(user.id, raw) : NO_SESSION;
}

export async function suggestPlacesAction(query: string): Promise<ActionResult<Place[]>> {
  const user = await getCurrentUser();
  return user ? suggestPlaces(user.id, query) : NO_SESSION;
}

export async function uploadCvAction(formData: FormData): Promise<ActionResult<CvView>> {
  const user = await getCurrentUser();
  if (!user) return NO_SESSION;
  // Le consentement est contrôlé avant même de lire le fichier.
  if (formData.get("consent") !== "true") return { ok: false, errors: { cvc: CV_CONSENT_MESSAGE } };
  const file = formData.get("cv");
  if (!(file instanceof File) || file.size === 0) return { ok: false, errors: { cv: "Choisis un fichier PDF ou DOCX." } };
  if (file.size > CV_MAX_BYTES) return { ok: false, errors: { cv: "Ton CV doit faire 10 Mo maximum." } };
  return submitCv(user.id, {
    bytes: new Uint8Array(await file.arrayBuffer()),
    mime: file.type, // contrôlé aussi sur les premiers octets (detectCvKind)
    consent: true,
    knownNames: user.firstName ? [user.firstName] : [],
  });
}

export async function editCvItemAction(kind: unknown, id: unknown, values: unknown): Promise<ActionResult<CvView>> {
  const user = await getCurrentUser();
  return user ? editCvItem(user.id, kind, id, values) : NO_SESSION;
}

export async function removeCvItemAction(kind: unknown, id: unknown): Promise<ActionResult<CvView>> {
  const user = await getCurrentUser();
  return user ? removeCvItem(user.id, kind, id) : NO_SESSION;
}

export async function addCvSkillAction(raw: unknown): Promise<ActionResult<CvView>> {
  const user = await getCurrentUser();
  return user ? addSkill(user.id, raw) : NO_SESSION;
}

export async function removeCvAction(): Promise<ActionResult<CvView>> {
  const user = await getCurrentUser();
  return user ? removeCv(user.id) : NO_SESSION;
}

export async function finishOnboardingAction(): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) return NO_SESSION;
  const result = await submitFinal(user.id);
  if (result.ok) await requestRadar(user.id);
  return result;
}
