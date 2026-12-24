// Réglages du moteur de recherche. Toute valeur « à ajuster après mesure » du dossier est ici.

export const ALGO_VERSION = 3;
export const SCORE_VERSION = 1;
/** Version des unités de requête : la changer invalide tout le cache (nouvelle clé). */
export const UNIT_VERSION = 1;

/** Interrupteur La bonne alternance (CGU art. 5.2) : désactivée sauf « true » explicite. */
export const isLbaEnabled = (env: Record<string, string | undefined> = process.env) => env.ENABLE_LBA === "true";

/** Durée maximale de conservation des données Google autres que le place_id (conditions EEA). */
export const GOOGLE_DATA_TTL_DAYS = 30;
/** Field mask imposé : ni displayName ni location. */
export const GOOGLE_FIELD_MASK = "places.id,places.websiteUri";

const DAY = 24 * 3600 * 1000;
export const days = (n: number) => n * DAY;

/** Fraîcheur (figure 7 du dossier). */
export const TTL = {
  lba: days(7),
  lbb: days(7),
  sirene: days(30),
  /** Unité Sirene vide : réessayée vite (protège contre une date de bascule NAF 2025 inexacte). */
  sireneEmpty: days(1),
  website: days(180),
  websiteNotFound: days(30),
  analysis: days(90),
} as const;

export const LEASE_MS = 5 * 60 * 1000;

/**
 * Bascule Sirene vers la NAF 2025 : « début janvier 2027, date précise à venir » (INSEE).
 * Avant : variable provisoire activitePrincipaleNAF25Etablissement. Après : activitePrincipaleEtablissement.
 * 5 janvier = date annoncée sur data.gouv.fr ; surchargeable par SIRENE_NAF25_SWITCH_DATE.
 */
export const sireneNaf25SwitchDate = () => new Date(process.env.SIRENE_NAF25_SWITCH_DATE || "2027-01-05T00:00:00Z");

/** Grille H3. */
export const H3_BASE_RES = 5;
export const H3_MAX_RES = 8;
export const LBA_SATURATION = 150;
export const LBB_PAGE_SIZE = 100;
export const SIRENE_PAGE_SIZE = 1000;
export const SIRENE_VERIFY_BATCH = 100;

/** Sélection du jour. */
export const DAILY_QUOTA = 5;
export const MAX_PER_SECTOR = 2;
export const MAX_PER_COMMUNE = 2;
export const EXPLORATION_EVERY = 5;
export const EXPLORATION_RANKS = [20, 100] as const;
export const CROWD_THRESHOLD = 10;
export const CROWD_PENALTY = 15;
export const POOL_LOW_DAYS = 3;

/**
 * Plafonds des appels payants, en unités du fournisseur (Firecrawl : crédits ; les autres : requêtes).
 * Valeurs de bêta calées sur les offres gratuites : Firecrawl 1 000 crédits/mois, Places Enterprise 1 000/mois.
 */
export const BUDGETS = {
  firecrawl: { day: 150, month: 1000 },
  google_places: { day: 50, month: 1000 },
  deepinfra: { day: 500, month: 10000 },
} as const;
export type PaidProvider = keyof typeof BUDGETS;

export const DEEPINFRA_MODEL = "openai/gpt-oss-20b";
export const PROMPT_VERSION = "company-profile-1";
/** ≈ 3 000 tokens. */
export const MAX_SOURCE_CHARS = 12_000;
/** Radar « actif » : consulté depuis moins de 14 jours. */
export const ACTIVE_RADAR_DAYS = 14;
export const USER_AGENT = "StageRadarBot";
