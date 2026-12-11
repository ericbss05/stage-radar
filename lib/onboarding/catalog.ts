// Référentiel de l'onboarding : postes, domaines, secteurs, durées.
// Source unique, partagée par le navigateur (affichage) et le serveur (validation) : un identifiant inconnu est refusé.

export const DOMAINES = [
  { id: "marketing", label: "Marketing et communication" },
  { id: "vente", label: "Vente et relation client" },
  { id: "finance", label: "Finance et gestion" },
  { id: "rh", label: "Ressources humaines" },
  { id: "achats", label: "Achats et logistique" },
  { id: "data", label: "Data et numérique" },
  { id: "produit", label: "Produit et projet" },
] as const;

export type DomaineId = (typeof DOMAINES)[number]["id"];

/** `kw` : mots-clés de recherche (sans accents). */
export const POSTES: readonly { id: string; label: string; domain: DomaineId; kw: string }[] = [
  { id: "marketing-digital", label: "Marketing digital", domain: "marketing", kw: "seo sea growth acquisition" },
  { id: "content-marketing", label: "Content marketing", domain: "marketing", kw: "contenu redaction editorial" },
  { id: "community-management", label: "Community management", domain: "marketing", kw: "reseaux sociaux social media" },
  { id: "product-marketing", label: "Product marketing", domain: "marketing", kw: "pmm lancement positionnement" },
  { id: "communication", label: "Communication", domain: "marketing", kw: "relations presse rp corporate" },
  { id: "evenementiel", label: "Événementiel", domain: "marketing", kw: "evenement salon" },
  { id: "business-development", label: "Business development", domain: "vente", kw: "bizdev developpement commercial prospection" },
  { id: "strategie-commerciale", label: "Stratégie commerciale", domain: "vente", kw: "commercial strategie" },
  { id: "vente", label: "Vente", domain: "vente", kw: "commercial technico-commercial" },
  { id: "relation-client", label: "Relation client", domain: "vente", kw: "service client conseiller" },
  { id: "customer-success", label: "Customer success", domain: "vente", kw: "fidelisation account manager" },
  { id: "commerce-international", label: "Commerce international", domain: "vente", kw: "export import" },
  { id: "controle-de-gestion", label: "Contrôle de gestion", domain: "finance", kw: "budget reporting" },
  { id: "comptabilite", label: "Comptabilité", domain: "finance", kw: "compta comptable" },
  { id: "audit", label: "Audit", domain: "finance", kw: "commissariat aux comptes interne externe" },
  { id: "analyse-financiere", label: "Analyse financière", domain: "finance", kw: "analyste financier credit" },
  { id: "tresorerie", label: "Trésorerie", domain: "finance", kw: "cash tresorier" },
  { id: "fiscalite", label: "Fiscalité", domain: "finance", kw: "impots fiscal tax" },
  { id: "banque-assurance", label: "Banque et assurance", domain: "finance", kw: "conseiller clientele charge de clientele" },
  { id: "gestion-de-patrimoine", label: "Gestion de patrimoine", domain: "finance", kw: "conseiller patrimonial investissement" },
  { id: "finance-de-marche", label: "Finance de marché", domain: "finance", kw: "trading marches front middle office" },
  { id: "ressources-humaines", label: "Ressources humaines", domain: "rh", kw: "rh generaliste" },
  { id: "recrutement", label: "Recrutement", domain: "rh", kw: "talent acquisition sourcing" },
  { id: "paie-administration", label: "Paie et administration du personnel", domain: "rh", kw: "paie gestionnaire" },
  { id: "formation", label: "Formation", domain: "rh", kw: "developpement competences" },
  { id: "achats", label: "Achats", domain: "achats", kw: "acheteur approvisionnement sourcing" },
  { id: "supply-chain", label: "Supply chain", domain: "achats", kw: "chaine logistique planification" },
  { id: "logistique", label: "Logistique", domain: "achats", kw: "transport entrepot flux" },
  { id: "data-analyse", label: "Data analyse", domain: "data", kw: "data analyst donnees sql excel" },
  { id: "business-intelligence", label: "Business intelligence", domain: "data", kw: "bi reporting dashboard power bi" },
  { id: "gestion-de-produit", label: "Gestion de produit", domain: "produit", kw: "product manager owner" },
  { id: "gestion-de-projet", label: "Gestion de projet", domain: "produit", kw: "chef de projet pmo" },
  { id: "conseil", label: "Conseil en stratégie et organisation", domain: "produit", kw: "consultant consulting" },
];

export const posteLabel = (id: string) => POSTES.find((p) => p.id === id)?.label ?? id;
export const POSTE_IDS = POSTES.map((p) => p.id);

/**
 * Famille de poste, utilisée plus tard pour choisir le décideur à contacter.
 * Le schéma ne connaît que « sales » et « marketing » : les autres domaines restent sans famille (null).
 */
export const familyOf = (posteId: string): "sales" | "marketing" | null => {
  const d = POSTES.find((p) => p.id === posteId)?.domain;
  return d === "vente" ? "sales" : d === "marketing" ? "marketing" : null;
};

export const SECTEURS = ["Numérique", "Industrie", "Commerce", "Services", "Santé"] as const;

/**
 * Durées proposées → nombre de mois enregistré. « 4 à 6 mois » est stocké 6 (la borne haute) :
 * la base ne garde qu'un entier, et l'étiquette est reconstruite depuis cet entier.
 */
export const DUREES = [
  { months: 2, label: "2 mois" },
  { months: 6, label: "4 à 6 mois" },
  { months: 12, label: "12 mois" },
] as const;
export const dureeLabel = (months: number | null) => DUREES.find((d) => d.months === months)?.label ?? "—";

export const KIND_LABEL = { stage: "Stage", alternance: "Alternance" } as const;

export const RADIUS_MIN = 5;
export const RADIUS_MAX = 100;
export const RADIUS_STEP = 5;
export const MAX_POSTES = 3;

/** Retire accents et majuscules : sert aux recherches et aux dictionnaires. */
export const ascii = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
