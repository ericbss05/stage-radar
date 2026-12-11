import { z } from "zod";
import { addCvSkill, deleteCv, deleteCvItem, getCvView, replaceCvFeatures, updateCvItem, type CvView } from "@/db/queries/cv";
import { getLatestConsents, recordConsents } from "@/db/queries/onboarding";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import { fieldErrors, type ActionResult } from "@/lib/onboarding/schemas";
import { runCvPipeline } from "./pipeline";
import { CV_ITEM_KINDS, idSchema, itemSchemas, skillSchema, type CvItemKind } from "./schemas";
import { CvError, type CvAnalyzer } from "./types";

export const CV_CONSENT_MESSAGE = "Pour analyser ton CV, accepte son traitement, ou retire le fichier.";
const RATE_MESSAGE = "Tu as envoyé beaucoup de fichiers : patiente un peu avant de réessayer.";

/**
 * Envoi d'un CV : consentement → débit → pipeline en mémoire → caractéristiques en base.
 * Le consentement est exigé ICI, côté serveur, avant toute lecture du fichier : la case cochée dans le
 * navigateur ne prouve rien. Le fichier n'est jamais écrit nulle part.
 */
export async function submitCv(
  userId: string,
  input: { bytes: Uint8Array; mime: string; consent: boolean; knownNames?: string[] },
  analyzer?: CvAnalyzer,
): Promise<ActionResult<CvView>> {
  if (input.consent !== true) return { ok: false, errors: { cvc: CV_CONSENT_MESSAGE } };
  try {
    await enforceRateLimit(userId, "cv_upload");
  } catch (e) {
    if (e instanceof RateLimitError) return { ok: false, errors: { cv: RATE_MESSAGE } };
    throw e;
  }
  // Consentement archivé (une ligne seulement si la décision change), puis traitement.
  await recordConsents(userId, { cv_analysis: true });
  try {
    const { features } = await runCvPipeline({ bytes: input.bytes, mime: input.mime, knownNames: input.knownNames }, analyzer);
    await replaceCvFeatures(userId, features);
  } catch (e) {
    // Message fixe et code seulement : jamais le texte du CV ni le message d'une bibliothèque.
    if (e instanceof CvError) return { ok: false, errors: { cv: e.message } };
    console.error("cv_pipeline_failed");
    return { ok: false, errors: { cv: "Une erreur est survenue pendant l’analyse. Réessaie, ou passe cette étape." } };
  }
  return { ok: true, data: await getCvView(userId) };
}

const NOT_FOUND = { ok: false, errors: { form: "Cet élément n’existe plus." } } as const;

export async function editCvItem(userId: string, rawKind: unknown, rawId: unknown, rawValues: unknown): Promise<ActionResult<CvView>> {
  const kind = z.enum(CV_ITEM_KINDS).safeParse(rawKind);
  const id = idSchema.safeParse(rawId);
  if (!kind.success || !id.success) return NOT_FOUND;
  const parsed = itemSchemas[kind.data].safeParse(rawValues);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  if (!(await updateCvItem(userId, kind.data, id.data, parsed.data))) return NOT_FOUND;
  return { ok: true, data: await getCvView(userId) };
}

export async function removeCvItem(userId: string, rawKind: unknown, rawId: unknown): Promise<ActionResult<CvView>> {
  const kind = z.enum(CV_ITEM_KINDS).safeParse(rawKind);
  const id = idSchema.safeParse(rawId);
  if (!kind.success || !id.success) return NOT_FOUND;
  await deleteCvItem(userId, kind.data as CvItemKind, id.data);
  return { ok: true, data: await getCvView(userId) };
}

export async function addSkill(userId: string, raw: unknown): Promise<ActionResult<CvView>> {
  const parsed = skillSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  // Même règle qu'à l'envoi : pas de caractéristiques sans consentement d'analyse du CV.
  if ((await getLatestConsents(userId)).cv_analysis !== true) return { ok: false, errors: { form: CV_CONSENT_MESSAGE } };
  if (!(await addCvSkill(userId, parsed.data.label, parsed.data.kind))) return { ok: false, errors: { label: "Tu as atteint la limite de 60 éléments." } };
  return { ok: true, data: await getCvView(userId) };
}

export async function removeCv(userId: string): Promise<ActionResult<CvView>> {
  await deleteCv(userId);
  return { ok: true, data: await getCvView(userId) };
}

export { getCvView };
