export type SiteOutcome = "found" | "not_found" | "ambiguous";
export type Famille = "Vente" | "Marketing";

export interface Company {
  id: string;
  siren: string;
  name: string;
  city: string;
  km: number;
  naf: string;
  size: string;
  small: boolean;
  lbb: boolean;
  k: { lbb: number; fit: number; size: number; dist: number };
  siteOutcome: SiteOutcome;
  contactable: boolean;
  generic: boolean;
  desc: string;
  fresh: boolean;
}

const mk = (
  n: number, name: string, city: string, km: number, naf: string, size: string, small: boolean, lbb: boolean,
  k: Company["k"], siteOutcome: SiteOutcome, desc: string, contactable = true, fresh = false
): Company => ({
  id: "c" + n, siren: "9000000" + String(n).padStart(2, "0"), name, city, km, naf, size, small, lbb, k, siteOutcome, desc,
  contactable, generic: n === 5, fresh,
});

export const BASE: Company[] = [
  mk(1, "Atelier Exemple Numérique", "Quetigny", 6, "Programmation informatique", "20 à 49", true, true, { lbb: 1, fit: .9, size: .8, dist: .85 }, "found", "Développe des applications web et mobiles sur mesure pour des PME de la région."),
  mk(2, "Maison Exemple Conseil", "Dijon", 2, "Conseil en gestion", "10 à 19", true, true, { lbb: 1, fit: .95, size: .6, dist: .95 }, "found", "Cabinet de conseil en organisation et en stratégie pour des entreprises de taille moyenne."),
  mk(3, "Exemple Logistique Bourgogne", "Longvic", 5, "Entreposage", "100 à 199", false, false, { lbb: 0, fit: .8, size: .5, dist: .8 }, "found", "Stocke et expédie des marchandises pour des enseignes régionales."),
  mk(4, "Studio Exemple Digital", "Dijon", 1, "Agence de publicité", "6 à 9", true, true, { lbb: 1, fit: 1, size: .9, dist: 1 }, "found", "Agence qui crée des campagnes publicitaires et des sites pour des marques locales."),
  mk(5, "Cave Exemple & Fils", "Nuits-Saint-Georges", 22, "Commerce de boissons", "50 à 99", false, false, { lbb: 0, fit: .5, size: .6, dist: .55 }, "found", "Négoce de vins et de spiritueux auprès de restaurants et de cavistes.", false),
  mk(6, "Exemple Énergies Services", "Chenôve", 5, "Ingénierie", "250 à 499", false, false, { lbb: 0, fit: .6, size: .3, dist: .85 }, "found", "Bureau d’études qui conçoit des installations énergétiques pour l’industrie et les collectivités.", false),
  mk(7, "Laboratoire Exemple", "Fontaine-lès-Dijon", 5, "Recherche-développement", "20 à 49", true, false, { lbb: 0, fit: .5, size: .7, dist: .85 }, "found", "Laboratoire de recherche appliquée en cosmétique et en agroalimentaire."),
  mk(8, "Exemple Mobilité", "Genlis", 19, "Commerce de véhicules", "20 à 49", true, false, { lbb: 0, fit: .4, size: .7, dist: .35 }, "not_found", "Concession de véhicules neufs et d’occasion, avec atelier de réparation."),
  mk(9, "Exemple Assurances Mutuelle", "Dijon", 3, "Assurance", "500 et plus", false, false, { lbb: 0, fit: .7, size: .2, dist: .9 }, "found", "Mutuelle d’assurance pour particuliers et professionnels."),
  mk(10, "Exemple Textile Talant", "Talant", 4, "Fabrication de textiles", "10 à 19", true, false, { lbb: 0, fit: .3, size: .8, dist: .9 }, "ambiguous", "Fabricant de textiles techniques pour l’ameublement."),
];
export const EXTRA: Company[] = [
  mk(11, "Nouvelle Exemple Cloud", "Dijon", 1, "Conseil en systèmes informatiques", "10 à 19", true, true, { lbb: 1, fit: .9, size: .7, dist: 1 }, "found", "Accompagne les PME dans leur passage au cloud et à la cybersécurité.", true, true),
  mk(12, "Exemple Formation Bourgogne", "Quetigny", 6, "Formation continue", "20 à 49", true, false, { lbb: 0, fit: .6, size: .7, dist: .85 }, "found", "Organisme de formation pour adultes en gestion et en numérique.", true, true),
];

export const W = { lbb: 0.35, fit: 0.3, size: 0.15, dist: 0.2 };
export const scoreOf = (c: Company) => W.lbb * c.k.lbb + W.fit * c.k.fit + W.size * c.k.size + W.dist * c.k.dist;
export const COMPS: [keyof Company["k"], string][] = [
  ["lbb", "Signal France Travail"], ["fit", "Adéquation poste et secteur"], ["size", "Taille"], ["dist", "Proximité"],
];
export const QUOTA = 5;

export const DOMAINES = [
  { id: "marketing", label: "Marketing et communication" },
  { id: "vente", label: "Vente et relation client" },
  { id: "finance", label: "Finance et gestion" },
  { id: "rh", label: "Ressources humaines" },
  { id: "achats", label: "Achats et logistique" },
  { id: "data", label: "Data et numérique" },
  { id: "produit", label: "Produit et projet" },
];
const p = (id: string, label: string, d: string, kw: string) => ({ id, label, d, kw });
export const POSTES = [
  p("marketing-digital", "Marketing digital", "marketing", "seo sea growth acquisition"),
  p("content-marketing", "Content marketing", "marketing", "contenu redaction editorial"),
  p("community-management", "Community management", "marketing", "reseaux sociaux social media"),
  p("product-marketing", "Product marketing", "marketing", "pmm lancement positionnement"),
  p("communication", "Communication", "marketing", "relations presse rp corporate"),
  p("evenementiel", "Événementiel", "marketing", "evenement salon"),
  p("business-development", "Business development", "vente", "bizdev developpement commercial prospection"),
  p("strategie-commerciale", "Stratégie commerciale", "vente", "commercial strategie"),
  p("vente", "Vente", "vente", "commercial technico-commercial"),
  p("relation-client", "Relation client", "vente", "service client conseiller"),
  p("customer-success", "Customer success", "vente", "fidelisation account manager"),
  p("commerce-international", "Commerce international", "vente", "export import"),
  p("controle-de-gestion", "Contrôle de gestion", "finance", "budget reporting"),
  p("comptabilite", "Comptabilité", "finance", "compta comptable"),
  p("audit", "Audit", "finance", "commissariat aux comptes interne externe"),
  p("analyse-financiere", "Analyse financière", "finance", "analyste financier credit"),
  p("tresorerie", "Trésorerie", "finance", "cash tresorier"),
  p("fiscalite", "Fiscalité", "finance", "impots fiscal tax"),
  p("banque-assurance", "Banque et assurance", "finance", "conseiller clientele charge de clientele"),
  p("gestion-de-patrimoine", "Gestion de patrimoine", "finance", "conseiller patrimonial investissement"),
  p("finance-de-marche", "Finance de marché", "finance", "trading marches front middle office"),
  p("ressources-humaines", "Ressources humaines", "rh", "rh generaliste"),
  p("recrutement", "Recrutement", "rh", "talent acquisition sourcing"),
  p("paie-administration", "Paie et administration du personnel", "rh", "paie gestionnaire"),
  p("formation", "Formation", "rh", "developpement competences"),
  p("achats", "Achats", "achats", "acheteur approvisionnement sourcing"),
  p("supply-chain", "Supply chain", "achats", "chaine logistique planification"),
  p("logistique", "Logistique", "achats", "transport entrepot flux"),
  p("data-analyse", "Data analyse", "data", "data analyst donnees sql excel"),
  p("business-intelligence", "Business intelligence", "data", "bi reporting dashboard power bi"),
  p("gestion-de-produit", "Gestion de produit", "produit", "product manager owner"),
  p("gestion-de-projet", "Gestion de projet", "produit", "chef de projet pmo"),
  p("conseil", "Conseil en stratégie et organisation", "produit", "consultant consulting"),
];
export const posteLabel = (id: string) => POSTES.find((x) => x.id === id)?.label ?? id;
export const SECTEURS = ["Numérique", "Industrie", "Commerce", "Services", "Santé"];
export const DUREES = ["2 mois", "4 à 6 mois", "12 mois"];

export const ascii = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const slug = (n: string) => ascii(n).replace(/&/g, "et").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const monthFr = (v: string) => {
  const [y, m] = v.split("-");
  return new Date(+y, +m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
};

const LOGO_COLORS = [["#ff6b1a", "#ffb57a"], ["#2563eb", "#93c5fd"], ["#059669", "#6ee7b7"], ["#7c3aed", "#c4b5fd"], ["#db2777", "#f9a8d4"], ["#0f172a", "#64748b"]];
const LOGO_SHAPES = [
  '<circle cx="32" cy="32" r="14" fill="#fff"/>',
  '<rect x="20" y="20" width="24" height="24" rx="4" fill="#fff" transform="rotate(45 32 32)"/>',
  '<path d="M32 16 L48 46 H16 Z" fill="#fff"/>',
  '<rect x="18" y="18" width="8" height="28" rx="3" fill="#fff"/><rect x="30" y="26" width="8" height="20" rx="3" fill="#fff"/><rect x="42" y="12" width="6" height="34" rx="3" fill="#fff" opacity=".85"/>',
  '<circle cx="32" cy="32" r="14" fill="none" stroke="#fff" stroke-width="7"/>',
];
export function logoSvg(c: Company) {
  const n = +c.id.slice(1), [a, b] = LOGO_COLORS[n % LOGO_COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/>${LOGO_SHAPES[n % LOGO_SHAPES.length]}</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

export const ROLE = { Vente: "Directeur·rice commercial·e", Marketing: "Responsable marketing" } as const;
export const titleFor = (c: Company, fam: Famille) => (c.small ? "Dirigeant·e" : ROLE[fam]);

export interface CvData {
  formation: { t: string; m: string }[];
  experiences: { t: string; m: string; d: string }[];
  skills: string[];
  langs: string[];
}
export const demoCv = (): CvData => ({
  formation: [{ t: "Master · Stratégie commerciale", m: "En cours" }, { t: "Licence · Gestion", m: "Obtenue" }],
  experiences: [
    { t: "Conseiller de vente", m: "Retail · Stage · 6 mois", d: "Conseil client, atteinte d’objectifs de vente" },
    { t: "Assistant marketing digital", m: "Start-up SaaS · Stage · 3 mois", d: "Newsletters, réseaux sociaux, reporting" },
    { t: "Entrepreneur individuel", m: "Services · 1 an", d: "Prospection, relation client, facturation" },
  ],
  skills: ["Prospection", "Négociation", "Excel", "SEO", "CRM", "Réseaux sociaux", "Canva"],
  langs: ["Français · natif", "Anglais · B2"],
});
