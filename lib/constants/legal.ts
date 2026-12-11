/**
 * Informations légales : à remplir UNE SEULE FOIS ici.
 * Les valeurs entre crochets s'affichent en jaune sur les pages tant qu'elles ne sont pas remplacées.
 * Fais relire par un juriste avant l'ouverture publique.
 */
/**
 * Durée maximale de conservation des inscrits, en mois.
 * Source unique : utilisée par la page de confidentialité ET par la purge automatique,
 * pour que ce qui est promis et ce qui est fait ne divergent jamais.
 */
export const RETENTION_MONTHS = 12;

export const LEGAL = {
  name: "Eric BUISSON",
  siren: "103935276",
  address: "18 avenue Salvador Allende 69100 Villeurbanne",
  email: "eric.buisson.pro@gmail.com",
  phone: "0668087235",
  vat: "Non applicable, article 293 B du CGI",
  updatedAt: "8 Décembre 2026",
  dbRegion: "Union européenne (Francfort)",
  retention: `${RETENTION_MONTHS} mois`,
  emailProvider: "Resend",
  transferSafeguard:
    "le Data Privacy Framework UE-États-Unis, auquel Vercel et Neon (groupe Databricks) sont certifiés, et les clauses contractuelles types de la Commission européenne prévues dans leurs accords de traitement des données",
} as const;

/**
 * Version des textes juridiques (CGU et politique de confidentialité) affichés pendant l'onboarding.
 * Source unique : enregistrée avec chaque consentement, pour savoir quel texte l'étudiant a accepté.
 * À incrémenter à chaque changement de fond des textes. Le suffixe « brouillon » disparaît après relecture juridique.
 */
export const LEGAL_VERSION = "0.2-brouillon";
