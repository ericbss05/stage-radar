/** Texte d'un CV dont l'identité directe a été retirée. Seule `redactIdentity` sait en produire. */
export type RedactedText = string & { readonly __brand: "RedactedText" };

/** Ce que Stage Radar garde d'un CV : des caractéristiques, jamais l'identité ni le texte d'origine. */
export type CvFeatures = {
  skills: string[];
  tools: string[];
  domains: string[];
  languages: { language: string; level: string | null }[];
  education: { degree: string; field: string | null; endYear: number | null }[];
  experiences: { title: string; sector: string | null; durationMonths: number | null; summary: string | null }[];
};

/**
 * Point de branchement d'un futur analyseur (par exemple un modèle de langage).
 * Il ne reçoit QUE du texte déjà expurgé (`RedactedText`) : le type empêche de lui passer le texte brut.
 * Phase 3 : une seule implémentation, locale et déterministe (`LocalCvAnalyzer`), sans appel réseau.
 */
export interface CvAnalyzer {
  analyze(text: RedactedText): Promise<CvFeatures>;
}

export type CvErrorCode = "bad_type" | "too_large" | "empty" | "no_text" | "unreadable" | "too_long";

/** Erreur à message fixe : ne contient jamais d'extrait du CV (elle peut être journalisée). */
export class CvError extends Error {
  constructor(public code: CvErrorCode) {
    super(CV_ERROR_MESSAGES[code]);
    this.name = "CvError";
  }
}

export const CV_ERROR_MESSAGES: Record<CvErrorCode, string> = {
  bad_type: "Seuls les fichiers PDF et DOCX sont acceptés.",
  too_large: "Ton CV doit faire 10 Mo maximum.",
  empty: "Ce fichier est vide.",
  no_text: "Ce fichier ne contient pas de texte lisible (un scan ?). Utilise un PDF ou un DOCX exporté depuis un traitement de texte, ou passe cette étape.",
  unreadable: "Nous n’avons pas pu lire ce fichier. Vérifie qu’il n’est pas protégé par un mot de passe ou abîmé.",
  too_long: "Ce document est trop long pour un CV (15 pages maximum).",
};
