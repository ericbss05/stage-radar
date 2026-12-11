import { z } from "zod";
import { containsDirectIdentifier } from "./redact";

// Corrections faites par l'étudiant sur les caractéristiques retenues. Même règle que le pipeline :
// pas de coordonnées dans ces champs (l'étudiant ne peut pas, même sans le vouloir, y remettre son e-mail).

const text = (max = 80) =>
  z
    .string()
    .trim()
    .min(1, "Ce champ ne peut pas être vide.")
    .max(max, `${max} caractères maximum.`)
    .refine((s) => !containsDirectIdentifier(s), "N’écris pas de coordonnées (e-mail, téléphone, lien) ici.");
const optionalText = (max = 80) => z.union([z.literal("").transform(() => null), text(max)]).nullable();

export const CV_ITEM_KINDS = ["skill", "language", "education", "experience"] as const;
export type CvItemKind = (typeof CV_ITEM_KINDS)[number];

export const SKILL_KINDS = ["skill", "tool", "domain"] as const;

export const skillSchema = z.object({ label: text(60), kind: z.enum(SKILL_KINDS).default("skill") });
export const languageSchema = z.object({ language: text(40), level: optionalText(20) });
export const educationSchema = z.object({
  degree: text(80),
  field: optionalText(80),
  endYear: z.number().int().min(1950).max(2100).nullable(),
});
export const experienceSchema = z.object({
  title: text(80),
  sector: optionalText(80),
  durationMonths: z.number().int().min(1).max(120).nullable(),
  summary: optionalText(200),
});

export const itemSchemas = {
  skill: skillSchema,
  language: languageSchema,
  education: educationSchema,
  experience: experienceSchema,
} as const;

export const idSchema = z.string().uuid();
