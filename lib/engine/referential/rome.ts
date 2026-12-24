/**
 * Poste de l'onboarding → codes ROME. Table maison versionnée, jamais générée à la volée.
 * Chaque code est contrôlé par un test contre l'arborescence officielle (rome-fiches.json).
 * Le RATTACHEMENT poste → fiche est un choix produit, à relire.
 */
export const ROME_TABLE_VERSION = 1;

export const POSTE_ROMES: Record<string, readonly string[]> = {
  "marketing-digital": ["M1718", "M1716"],
  "content-marketing": ["E1127", "E1119"],
  "community-management": ["E1101", "E1124"],
  "product-marketing": ["M1705", "M1703"],
  communication: ["E1112", "E1103"],
  evenementiel: ["E1107"],
  "business-development": ["M1707", "D1402"],
  "strategie-commerciale": ["M1707"],
  vente: ["D1407", "D1416"],
  "relation-client": ["D1415", "D1408"],
  "customer-success": ["D1415", "M1704"],
  "commerce-international": ["D1433", "D1429"],
  "controle-de-gestion": ["M1204"],
  comptabilite: ["M1203"],
  audit: ["M1202"],
  "analyse-financiere": ["M1201"],
  tresorerie: ["M1207"],
  fiscalite: ["K1911"],
  "banque-assurance": ["C1206", "C1102"],
  "gestion-de-patrimoine": ["C1205"],
  "finance-de-marche": ["C1302", "C1305"],
  "ressources-humaines": ["M1501"],
  recrutement: ["M1502"],
  "paie-administration": ["M1507"],
  formation: ["M1505"],
  achats: ["M1101"],
  "supply-chain": ["N1305", "N1303"],
  logistique: ["N1301"],
  "data-analyse": ["M1419"],
  "business-intelligence": ["M1851", "M1824"],
  "gestion-de-produit": ["M1703", "M1864"],
  "gestion-de-projet": ["M1828"],
  conseil: ["M1429"],
};

export const romesForPostes = (postes: readonly string[]) => [...new Set(postes.flatMap((p) => POSTE_ROMES[p] ?? []))].sort();
