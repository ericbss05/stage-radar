import { check, index, integer, pgTable, smallint, text, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createdAt, id, tstz, updatedAt } from "./_helpers";
import { cvStatus } from "./enums";
import { users } from "./users";

/**
 * Métadonnées du CV. Le fichier n'est PAS en base : `storageKey` pointe vers le fichier chiffré,
 * dans un stockage encore à choisir (voir docs/roadmap.md). Nullable en attendant la décision.
 */
export const cvDocuments = pgTable("cv_documents", {
  id: id(),
  userId: uuid("user_id").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  status: cvStatus("status").notNull().default("none"),
  displayName: text("display_name"),
  analyzedAt: tstz("analyzed_at"),
  storageKey: text("storage_key"),
  sizeBytes: integer("size_bytes"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// Caractéristiques extraites, SANS identité (ni nom, ni email, ni téléphone, ni adresse, ni nom d'employeur).
// Tables séparées plutôt que JSONB : l'étudiant peut retirer chaque élément un par un (DELETE ciblé, droit
// de rectification), et chaque ligne reste typée et exportable.

export const cvEducation = pgTable(
  "cv_education",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /** Diplôme préparé ou obtenu, ex. « Master marketing ». */
    degree: text("degree").notNull(),
    field: text("field"),
    endYear: smallint("end_year"),
    createdAt: createdAt(),
  },
  (t) => [index("cv_education_user_idx").on(t.userId)],
);

export const cvExperiences = pgTable(
  "cv_experiences",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    /** Secteur généralisé (ex. « Commerce de détail »), jamais le nom de l'employeur. */
    sector: text("sector"),
    durationMonths: smallint("duration_months"),
    summary: text("summary"),
    createdAt: createdAt(),
  },
  (t) => [index("cv_experiences_user_idx").on(t.userId)],
);

export const cvSkills = pgTable(
  "cv_skills",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    /** Nature de la caractéristique : compétence, outil ou domaine (ajouté en phase 3). */
    kind: text("kind").notNull().default("skill"),
    createdAt: createdAt(),
  },
  (t) => [
    index("cv_skills_user_idx").on(t.userId),
    check("cv_skills_kind_chk", sql`${t.kind} in ('skill', 'tool', 'domain')`),
  ],
);

export const cvLanguages = pgTable(
  "cv_languages",
  {
    id: id(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    language: text("language").notNull(),
    /** Niveau libre ou CECRL (A1 à C2). */
    level: text("level"),
    createdAt: createdAt(),
  },
  (t) => [index("cv_languages_user_idx").on(t.userId)],
);
