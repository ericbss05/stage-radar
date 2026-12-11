import { ascii, DOMAINES } from "@/lib/onboarding/catalog";
import type { CvAnalyzer, CvFeatures, RedactedText } from "./types";

// Analyseur LOCAL et DÉTERMINISTE : dictionnaires et règles, aucune clé, aucun appel réseau.
// Même texte → même résultat, ce qui se teste et s'explique. Il est volontairement prudent : mieux vaut
// rater une compétence (l'étudiant peut en ajouter) qu'en inventer une. La précision est « correcte, pas parfaite » :
// c'est pourquoi chaque caractéristique est montrée à l'étudiant, qui peut la corriger ou la supprimer.
// Une implémentation plus fine (modèle de langage) pourra remplacer celle-ci via l'interface CvAnalyzer.

type Entry = { label: string; re: RegExp };
const e = (label: string, pattern: string): Entry => ({ label, re: new RegExp(`(?<![a-z0-9+#])(?:${pattern})(?![a-z0-9+#])`) });

// Les motifs s'appliquent au texte sans accents ni majuscules (voir `ascii`).
const SKILLS: Entry[] = [
  e("Prospection", "prospection|prospecter"),
  e("Négociation", "negociation|negocier"),
  e("Relation client", "relation client|service client|gestion de la clientele"),
  e("Vente", "vente|vendre|technico-commercial"),
  e("Gestion de projet", "gestion de projet|conduite de projet|chef de projet"),
  e("Community management", "community manag\\w*|animation de communaute|reseaux sociaux"),
  e("Rédaction", "redaction|redacteur|redactrice|copywriting"),
  e("SEO", "seo|referencement naturel"),
  e("SEA", "sea|google ads|adwords|publicite en ligne"),
  e("Emailing", "emailing|newsletters?|e-mailing"),
  e("Marketing digital", "marketing digital|webmarketing|digital marketing"),
  e("Analyse de données", "analyse de donnees|data analyse|analyse de donnee|data analysis"),
  e("Reporting", "reporting|tableaux de bord"),
  e("Comptabilité", "comptabilite|comptable"),
  e("Contrôle de gestion", "controle de gestion|budget(?:s|aire)?"),
  e("Recrutement", "recrutement|sourcing de candidats|talent acquisition"),
  e("Paie", "paie|gestion de la paie"),
  e("Achats", "achats|approvisionnement"),
  e("Supply chain", "supply chain|chaine logistique"),
  e("Logistique", "logistique"),
  e("Événementiel", "evenementiel|organisation d'evenements|organisation devenements"),
  e("Communication", "communication (?:interne|externe|digitale)|relations presse"),
  e("Veille", "veille (?:concurrentielle|strategique|technologique|marche)"),
  e("Travail en équipe", "travail en equipe|esprit d'equipe"),
  e("Gestion de la relation client (CRM)", "crm|gestion de la relation client"),
  e("E-commerce", "e-?commerce|commerce en ligne"),
  e("Animation de réunion", "animation de reunion|animer des reunions"),
];

const TOOLS: Entry[] = [
  e("Excel", "excel"), e("Word", "word"), e("PowerPoint", "powerpoint|power point"), e("Power BI", "power ?bi"),
  e("Tableau", "tableau software|tableau desktop"), e("SQL", "sql|mysql|postgres(?:ql)?"), e("Python", "python"),
  e("JavaScript", "javascript"), e("TypeScript", "typescript"), e("React", "react"), e("HTML/CSS", "html|css"),
  e("Salesforce", "salesforce"), e("HubSpot", "hubspot"), e("SAP", "sap"), e("Canva", "canva"),
  e("Photoshop", "photoshop"), e("Illustrator", "illustrator"), e("Figma", "figma"), e("WordPress", "wordpress"),
  e("Google Analytics", "google analytics"), e("Notion", "notion"), e("Trello", "trello"), e("Jira", "jira"),
  e("Sage", "sage"), e("QuickBooks", "quickbooks"), e("Shopify", "shopify"), e("LinkedIn Sales Navigator", "sales navigator"),
];

const LANGUAGES: { label: string; re: string }[] = [
  { label: "Français", re: "francais" }, { label: "Anglais", re: "anglais|english" }, { label: "Espagnol", re: "espagnol|spanish" },
  { label: "Allemand", re: "allemand|german" }, { label: "Italien", re: "italien" }, { label: "Portugais", re: "portugais" },
  { label: "Chinois", re: "chinois|mandarin" }, { label: "Arabe", re: "arabe" }, { label: "Russe", re: "russe" },
  { label: "Japonais", re: "japonais" }, { label: "Néerlandais", re: "neerlandais" },
];
const LEVEL_WORDS: [RegExp, string][] = [
  [/\b(?:natif|native?|langue maternelle|maternelle)\b/, "Natif"],
  [/\b(?:bilingue)\b/, "Bilingue"],
  [/\b(?:courant|fluent|professionnel)\b/, "Courant"],
  [/\b(?:intermediaire|operationnel)\b/, "Intermédiaire"],
  [/\b(?:notions?|debutant|scolaire|basique)\b/, "Notions"],
];

const DOMAIN_KEYWORDS: Record<(typeof DOMAINES)[number]["id"], string[]> = {
  marketing: ["marketing", "communication", "community", "seo", "contenu", "brand", "publicite", "evenementiel"],
  vente: ["vente", "commercial", "prospection", "relation client", "business develop", "negociation", "client"],
  finance: ["finance", "comptab", "controle de gestion", "audit", "tresorerie", "fiscal", "budget"],
  rh: ["ressources humaines", "recrutement", "paie", "talent", "formation professionnelle"],
  achats: ["achats", "supply chain", "logistique", "approvisionnement"],
  data: ["data", "donnees", "business intelligence", "sql", "python", "power bi"],
  produit: ["product manager", "product owner", "gestion de projet", "chef de projet", "produit"],
};

const SECTORS: [RegExp, string][] = [
  [/\b(?:magasin|retail|boutique|distribution|grande surface|point de vente)\b/, "Commerce de détail"],
  [/\b(?:saas|logiciel|start-?up|application|web|numerique|digital|informatique)\b/, "Numérique"],
  [/\b(?:conseil|cabinet|consulting)\b/, "Conseil"],
  [/\b(?:banque|assurance|credit)\b/, "Banque et assurance"],
  [/\b(?:industrie|usine|production|fabrication)\b/, "Industrie"],
  [/\b(?:restauration|hotel|hotellerie|tourisme)\b/, "Restauration et tourisme"],
  [/\b(?:sante|hopital|clinique|pharmac\w+)\b/, "Santé"],
  [/\b(?:logistique|transport|entrepot)\b/, "Transport et logistique"],
  [/\b(?:association|ong|benevolat)\b/, "Associatif"],
];

const DEGREES: [RegExp, string][] = [
  [/\b(?:doctorat|phd)\b/, "Doctorat"],
  [/\b(?:mba)\b/, "MBA"],
  [/\b(?:master|m1|m2|msc)\b/, "Master"],
  [/\b(?:diplome d'ingenieur|ecole d'ingenieur|cycle ingenieur|ingenieur)\b/, "Diplôme d’ingénieur"],
  [/\b(?:bachelor)\b/, "Bachelor"],
  [/\b(?:licence|l3|l2|l1)\b/, "Licence"],
  [/\b(?:but|dut)\b/, "BUT / DUT"],
  [/\b(?:bts|bac ?\+ ?2)\b/, "BTS"],
  [/\b(?:baccalaureat|bac (?:general|pro|stmg|es|s|l)|bac)\b/, "Baccalauréat"],
];
const FIELDS: [RegExp, string][] = [
  [/marketing/, "Marketing"], [/commerce|commercial|vente/, "Commerce"], [/gestion/, "Gestion"], [/finance|comptab/, "Finance"],
  [/informatique|numerique|data|developpement/, "Informatique et numérique"], [/droit|juridique/, "Droit"],
  [/communication/, "Communication"], [/ressources humaines|\brh\b/, "Ressources humaines"], [/logistique|supply/, "Logistique"],
  [/management/, "Management"], [/economie/, "Économie"], [/ingenieur|ingenierie/, "Ingénierie"],
];

// ---------- Sections ----------
type Section = "experience" | "education" | "skills" | "languages" | "other";
const HEADINGS: [RegExp, Section][] = [
  [/^(?:experiences?(?: professionnelles?)?|parcours professionnel|stages?(?: et experiences)?|emplois?)$/, "experience"],
  [/^(?:formations?|etudes|diplomes?|parcours academique|education|cursus)$/, "education"],
  [/^(?:competences?(?: cles| techniques)?|skills|outils|logiciels|informatique|savoir-faire)$/, "skills"],
  [/^(?:langues?|languages?)$/, "languages"],
  [/^(?:centres? d'interets?|loisirs|hobbies|projets?|certifications?|profil|resume|a propos|references?|contact|divers|benevolat)$/, "other"],
];

function splitSections(text: string): Record<Section, string[]> & { all: string[] } {
  const out = { experience: [], education: [], skills: [], languages: [], other: [], all: [] } as Record<Section, string[]> & { all: string[] };
  let current: Section | null = null;
  // Lignes vides ignorées : les DOCX en intercalent entre chaque paragraphe, les PDF non.
  for (const line of text.split("\n").filter((l) => l.trim())) {
    const clean = ascii(line).replace(/[^a-z' +-]/g, "").replace(/\s+/g, " ").trim();
    const head = clean && clean.length <= 40 ? HEADINGS.find(([re]) => re.test(clean)) : undefined;
    if (head) { current = head[1]; continue; }
    out.all.push(line);
    if (current) out[current].push(line);
  }
  return out;
}

// ---------- Dates ----------
const MONTHS: Record<string, number> = { janvier: 1, janv: 1, fevrier: 2, fev: 2, mars: 3, avril: 4, avr: 4, mai: 5, juin: 6, juillet: 7, juil: 7, aout: 8, septembre: 9, sept: 9, octobre: 10, oct: 10, novembre: 11, nov: 11, decembre: 12, dec: 12 };
const D = "(?:(?:0?[1-9]|1[0-2])[/.-](?:20\\d{2}|19\\d{2})|(?:janv|janvier|fev|fevrier|mars|avr|avril|mai|juin|juil|juillet|aout|sept|septembre|oct|octobre|nov|novembre|dec|decembre)\\.? ?(?:20\\d{2}|19\\d{2})|(?:20\\d{2}|19\\d{2}))";
const NOW = "(?:present|aujourd'hui|actuel|en cours|ce jour)";
const RANGE = new RegExp(`(${D})\\s*(?:-|–|—|a|au|to|jusqu'a)\\s*(${D}|${NOW})`);

function parseDate(s: string, now: Date): { y: number; m: number | null } {
  if (new RegExp(`^${NOW}$`).test(s)) return { y: now.getFullYear(), m: now.getMonth() + 1 };
  const num = s.match(/^(\d{1,2})[/.-](\d{4})$/);
  if (num) return { y: +num[2], m: +num[1] };
  const word = s.match(/^([a-z]+)\.? ?(\d{4})$/);
  if (word && MONTHS[word[1]]) return { y: +word[2], m: MONTHS[word[1]] };
  return { y: +s.slice(-4), m: null };
}
function monthsBetween(a: string, b: string, now: Date): number | null {
  const from = parseDate(a, now), to = parseDate(b, now);
  if (from.m === null || to.m === null) return null; // années seules : trop imprécis pour une durée
  const n = (to.y - from.y) * 12 + (to.m - from.m) + 1;
  return n >= 1 && n <= 120 ? n : null;
}
const yearsIn = (s: string) => [...s.matchAll(/\b(19[89]\d|20\d{2})\b/g)].map((m) => +m[1]);

// ---------- Extraction ----------
const ROLE = /(?:stage|stagiaire|alternan|apprenti|assistant|charge|conseill|vendeu|responsable|developpeu|analyste|consultant|commercial|technico|animateu|animatri|hote|caissi|serveu|manager|coordinat|gestionnaire|comptable|technicien|operateu|agent|chef|directeu|freelance|entrepreneu|benevole|job etudiant|tuteu|moniteu|community|designer|ingenieu|business develop|redacteu|redactri|charge)/;

function roleTitle(line: string): string | null {
  const cleaned = line.replace(new RegExp(D, "gi"), " ").replace(/\(.*?\)/g, " ");
  // « Employeur – Poste » ou « Poste chez Employeur » : on garde le segment qui ressemble à un poste, jamais l'employeur.
  const segments = cleaned.split(/\s(?:chez|at)\s|\s[-–—|·•]\s|\s@\s|,|;|:/i).map((s) => s.replace(/^[-–—•·\s]+|[-–—•·\s]+$/g, ""));
  // Un intitulé est court : une phrase de description qui contient « responsable » n'en est pas un.
  const seg = segments.find((s) => s.length >= 4 && s.length <= 70 && s.split(/\s+/).length <= 7 && ROLE.test(ascii(s)));
  return seg ? seg.replace(/\s+/g, " ") : null;
}

function skillMatches(dict: Entry[], textAscii: string): string[] {
  return dict.filter((d) => d.re.test(textAscii)).map((d) => d.label);
}

export class LocalCvAnalyzer implements CvAnalyzer {
  constructor(private now: () => Date = () => new Date()) {}

  async analyze(text: RedactedText): Promise<CvFeatures> {
    const sections = splitSections(text);
    const whole = ascii(text);

    const skills = skillMatches(SKILLS, whole).slice(0, 15);
    // Les outils se cherchent dans tout le texte : les CV les citent souvent dans les expériences.
    const tools = skillMatches(TOOLS, whole).slice(0, 15);

    const domains = DOMAINES.filter((d) => DOMAIN_KEYWORDS[d.id].reduce((n, k) => n + whole.split(k).length - 1, 0) >= 2).map((d) => d.label).slice(0, 4);

    return {
      skills,
      tools,
      domains,
      languages: this.languages(sections.languages.length ? sections.languages : sections.all),
      education: this.education(sections.education.length ? sections.education : sections.all),
      experiences: this.experiences(sections.experience),
    };
  }

  private languages(lines: string[]): CvFeatures["languages"] {
    const out: CvFeatures["languages"] = [];
    for (const raw of lines) {
      const line = ascii(raw);
      for (const l of LANGUAGES) {
        const m = line.match(new RegExp(`(?<![a-z])(?:${l.re})(?![a-z])`));
        if (!m || out.some((o) => o.language === l.label)) continue;
        const after = line.slice(m.index! + m[0].length, m.index! + m[0].length + 40);
        const cefr = after.match(/\b([abc][12])\b/) ?? line.match(/\b([abc][12])\b/);
        const word = LEVEL_WORDS.find(([re]) => re.test(after) || (lines.length === 1 && re.test(line)));
        out.push({ language: l.label, level: cefr ? cefr[1].toUpperCase() : word ? word[1] : null });
      }
    }
    return out.slice(0, 8);
  }

  private education(lines: string[]): CvFeatures["education"] {
    const out: CvFeatures["education"] = [];
    for (const raw of lines) {
      const line = ascii(raw);
      const deg = DEGREES.find(([re]) => re.test(line));
      if (!deg) continue;
      const field = FIELDS.find(([re]) => re.test(line));
      const years = yearsIn(raw);
      const item = { degree: deg[1], field: field ? field[1] : null, endYear: years.length ? Math.max(...years) : null };
      if (!out.some((o) => o.degree === item.degree && o.endYear === item.endYear)) out.push(item);
    }
    return out.slice(0, 6);
  }

  private experiences(lines: string[]): CvFeatures["experiences"] {
    // Ancre = une ligne qui contient une période (« 09/2024 – 02/2025 »). Le poste se trouve sur la même ligne,
    // juste après (« date puis poste ») ou juste avant (« poste puis date ») : on essaie dans cet ordre.
    const anchors = lines.flatMap((l, i) => (RANGE.test(ascii(l)) ? [i] : []));
    // Un CV garde le même style d'un bout à l'autre : on compte quel côté porte le plus d'intitulés.
    const titleAt = (idx: number) => (idx >= 0 && idx < lines.length && !anchors.includes(idx) ? roleTitle(lines[idx]) : null);
    const after = anchors.filter((a) => titleAt(a + 1)).length;
    const before = anchors.filter((a) => titleAt(a - 1)).length;
    const offset = after > before ? 1 : -1;
    const picks = anchors.map((a) => {
      const sameLine = roleTitle(lines[a]);
      if (sameLine) return { a, title: sameLine, titleIdx: a };
      const title = titleAt(a + offset);
      return title ? { a, title, titleIdx: a + offset } : null;
    });
    const out: CvFeatures["experiences"] = [];
    picks.forEach((pick, k) => {
      if (!pick) return;
      const nextPick = picks.slice(k + 1).find(Boolean);
      const start = Math.min(pick.a, pick.titleIdx);
      // Le bloc s'arrête avant la ligne-titre du bloc suivant (qui peut précéder sa date).
      const end = nextPick ? Math.min(nextPick.a, nextPick.titleIdx) : lines.length;
      const body = lines.slice(start, end).filter((_, j) => start + j !== pick.titleIdx);
      const blockAscii = ascii(body.join("\n"));
      const range = ascii(lines[pick.a]).match(RANGE);
      const explicit = blockAscii.match(/\b(\d{1,2}) mois\b/);
      const months = range ? monthsBetween(range[1], range[2], this.now()) : explicit ? +explicit[1] : null;
      // Secteur et résumé : cherchés dans le CORPS du bloc, pas dans la ligne du poste (qui peut citer l'employeur).
      const sector = SECTORS.find(([re]) => re.test(blockAscii));
      // Résumé = uniquement des termes de NOS dictionnaires trouvés dans le bloc : jamais une phrase recopiée du CV.
      const terms = [...skillMatches(SKILLS, blockAscii), ...skillMatches(TOOLS, blockAscii)].slice(0, 6);
      out.push({ title: pick.title, sector: sector ? sector[1] : null, durationMonths: months, summary: terms.length ? terms.join(", ") : null });
    });
    return out.slice(0, 10);
  }
}
