import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { cvDocuments, cvEducation, cvExperiences, cvLanguages, cvSkills } from "@/db/schema";
import type { CvFeatures } from "@/lib/cv/types";
import type { CvItemKind } from "@/lib/cv/schemas";

// Chaque requête filtre sur `user_id` : un identifiant de ligne venu du navigateur ne suffit jamais
// à toucher la ligne d'un autre étudiant (« id = X ET user_id = moi »).

export type CvView = {
  status: "none" | "analyzing" | "analyzed";
  skills: { id: string; label: string; kind: string }[];
  languages: { id: string; language: string; level: string | null }[];
  education: { id: string; degree: string; field: string | null; endYear: number | null }[];
  experiences: { id: string; title: string; sector: string | null; durationMonths: number | null; summary: string | null }[];
};

export async function getCvView(userId: string): Promise<CvView> {
  const db = getDb();
  const [doc] = await db.select({ status: cvDocuments.status }).from(cvDocuments).where(eq(cvDocuments.userId, userId));
  const [skills, languages, education, experiences] = await Promise.all([
    db.select({ id: cvSkills.id, label: cvSkills.label, kind: cvSkills.kind }).from(cvSkills).where(eq(cvSkills.userId, userId)).orderBy(cvSkills.createdAt, cvSkills.label),
    db.select({ id: cvLanguages.id, language: cvLanguages.language, level: cvLanguages.level }).from(cvLanguages).where(eq(cvLanguages.userId, userId)).orderBy(cvLanguages.createdAt, cvLanguages.language),
    db.select({ id: cvEducation.id, degree: cvEducation.degree, field: cvEducation.field, endYear: cvEducation.endYear }).from(cvEducation).where(eq(cvEducation.userId, userId)).orderBy(cvEducation.createdAt, cvEducation.degree),
    db.select({ id: cvExperiences.id, title: cvExperiences.title, sector: cvExperiences.sector, durationMonths: cvExperiences.durationMonths, summary: cvExperiences.summary }).from(cvExperiences).where(eq(cvExperiences.userId, userId)).orderBy(cvExperiences.createdAt, cvExperiences.title),
  ]);
  return { status: doc?.status ?? "none", skills, languages, education, experiences };
}

/**
 * Remplace TOUTES les caractéristiques de l'étudiant par celles du dernier CV analysé, en une transaction (db.batch).
 * `display_name`, `storage_key` et `size_bytes` restent nuls : le fichier n'est pas conservé en phase 3,
 * et son nom contient souvent le nom de la personne.
 */
export async function replaceCvFeatures(userId: string, f: CvFeatures): Promise<void> {
  const db = getDb();
  const queries = [
    db.delete(cvSkills).where(eq(cvSkills.userId, userId)),
    db.delete(cvLanguages).where(eq(cvLanguages.userId, userId)),
    db.delete(cvEducation).where(eq(cvEducation.userId, userId)),
    db.delete(cvExperiences).where(eq(cvExperiences.userId, userId)),
    db
      .insert(cvDocuments)
      .values({ userId, status: "analyzed", analyzedAt: new Date() })
      .onConflictDoUpdate({ target: cvDocuments.userId, set: { status: "analyzed", analyzedAt: new Date(), displayName: null, storageKey: null, sizeBytes: null } }),
  ];
  const skillRows = [
    ...f.skills.map((label) => ({ userId, label, kind: "skill" })),
    ...f.tools.map((label) => ({ userId, label, kind: "tool" })),
    ...f.domains.map((label) => ({ userId, label, kind: "domain" })),
  ];
  if (skillRows.length) queries.push(db.insert(cvSkills).values(skillRows) as never);
  if (f.languages.length) queries.push(db.insert(cvLanguages).values(f.languages.map((l) => ({ userId, ...l }))) as never);
  if (f.education.length) queries.push(db.insert(cvEducation).values(f.education.map((e) => ({ userId, ...e }))) as never);
  if (f.experiences.length) queries.push(db.insert(cvExperiences).values(f.experiences.map((x) => ({ userId, ...x }))) as never);
  await db.batch(queries as [(typeof queries)[0], ...(typeof queries)[number][]]);
}

const TABLES = { skill: cvSkills, language: cvLanguages, education: cvEducation, experience: cvExperiences } as const;

/** Supprime une caractéristique de CET étudiant. Renvoie false si elle n'existe pas ou n'est pas à lui. */
export async function deleteCvItem(userId: string, kind: CvItemKind, id: string): Promise<boolean> {
  const t = TABLES[kind];
  const rows = await getDb().delete(t).where(and(eq(t.id, id), eq(t.userId, userId))).returning({ id: t.id });
  return rows.length > 0;
}

export async function updateCvItem(userId: string, kind: CvItemKind, id: string, values: Record<string, unknown>): Promise<boolean> {
  const t = TABLES[kind];
  const rows = await getDb().update(t).set(values).where(and(eq(t.id, id), eq(t.userId, userId))).returning({ id: t.id });
  return rows.length > 0;
}

/** Ajout manuel d'une compétence, d'un outil ou d'un domaine (limité à 60 lignes par étudiant). */
export async function addCvSkill(userId: string, label: string, kind: string): Promise<boolean> {
  const db = getDb();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(cvSkills).where(eq(cvSkills.userId, userId));
  if (n >= 60) return false;
  await db.insert(cvSkills).values({ userId, label, kind });
  // Un CV « analysé » existe dès qu'il y a au moins une caractéristique (cas d'un ajout sans fichier).
  await db.insert(cvDocuments).values({ userId, status: "analyzed", analyzedAt: new Date() }).onConflictDoNothing({ target: cvDocuments.userId });
  return true;
}

/** « Supprimer mon CV » : efface toutes les caractéristiques et la ligne de métadonnées. Il n'y a pas de fichier à effacer. */
export async function deleteCv(userId: string): Promise<void> {
  const db = getDb();
  await db.batch([
    db.delete(cvSkills).where(eq(cvSkills.userId, userId)),
    db.delete(cvLanguages).where(eq(cvLanguages.userId, userId)),
    db.delete(cvEducation).where(eq(cvEducation.userId, userId)),
    db.delete(cvExperiences).where(eq(cvExperiences.userId, userId)),
    db.delete(cvDocuments).where(eq(cvDocuments.userId, userId)),
  ]);
}
