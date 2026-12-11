import { ascii } from "@/lib/onboarding/catalog";
import type { RedactedText } from "./types";

// Retrait des données DIRECTES (nom, e-mail, téléphone, adresse, liens de profil) AVANT toute analyse.
// Règles et expressions régulières, sans IA : le résultat est reproductible et explicable.
// Limite assumée : aucune règle n'est parfaite (un nom très inhabituel, écrit sans signal autour, peut survivre).
// C'est pourquoi l'étudiant revoit chaque caractéristique retenue, et pourquoi le texte n'est jamais conservé.

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[a-z]{2,}/giu;
const URL_LIKE =
  /\b(?:https?:\/\/|www\.)\S+|\b(?:[a-z0-9-]+\.)*(?:linkedin|github|gitlab|behance|dribbble|malt|twitter|instagram|facebook|medium|youtube|tiktok)\.[a-z]{2,}\S*/giu;
// Téléphone : formats français (06 12 34 56 78, 06.12.34.56.78, +33 6 12 …) puis international générique.
const PHONE_FR = /(?:(?:\+|00)\s?33[\s.-]?\(?0?\)?|\b0)\s?[1-9](?:[\s.-]?\d{2}){4}\b/g;
const PHONE_INTL = /\+\d{1,3}[\s.-]?\(?\d{1,4}\)?(?:[\s.-]?\d{2,4}){2,4}\b/g;
const STREET =
  /\b\d{1,4}\s*(?:bis|ter)?\s*,?\s*(?:rue|avenue|av\.|boulevard|bd|chemin|impasse|all[ée]e|place|route|quai|cours|passage|square|r[ée]sidence|lotissement|cit[ée]|villa|hameau)\b[^\n]*/giu;
const POSTAL_CITY = /\b\d{5}\s+\p{Lu}[\p{L}'’-]+(?:[\s-]\p{L}[\p{L}'’-]*){0,3}/gu;
const BIRTH_LINE = /\b(?:n[ée]e?\s+le|date de naissance)\b[^\n]*/giu;
const BIRTH_DATE = /\b\d{1,2}[/.]\d{1,2}[/.](?:19[5-9]\d|200\d)\b/g;
const LABEL_LINE = /^\s*(?:adresse|t[ée]l[ée]phone|t[ée]l\.?|mobile|e-?mail|mail|courriel|linkedin|portfolio|site web|contact)\s*:?\s*$/gimu;

// Mots qui ressemblent à un prénom/nom (majuscule initiale) mais n'en sont pas : on ne les prend pas pour un nom.
const NOT_A_NAME = new Set(
  ("cv curriculum vitae profil resume etudiant etudiante stage stagiaire alternance alternant alternante recherche " +
    "assistant assistante marketing commercial commerciale vente digital communication gestion finance management " +
    "master licence bachelor bts but dut mba ingenieur ingenieure developpeur developpeuse responsable chef chargee charge " +
    "formation experience experiences competences langues langue projets contact informations personnelles " +
    "business international universite ecole institut lycee paris lyon marseille toulouse dijon lille nantes bordeaux " +
    "disponible permis et de du des la le les en au aux pour sur avec chez").split(" "),
);
// Mots de liaison jamais retirés, même s'ils figurent dans un nom (« de », « van », « le »).
const PARTICLES = new Set(["de", "du", "des", "la", "le", "les", "van", "von", "di", "da", "el", "al", "ben"]);

const wordRe = /[\p{L}][\p{L}'’-]*/gu;

/** Une ligne d'en-tête qui ressemble à « Prénom NOM » : 2 à 4 mots capitalisés, sans chiffre ni mot de métier. */
function looksLikeName(line: string): string[] | null {
  const t = line.trim();
  if (!t || t.length > 50 || /[\d@:/|•·]/.test(t)) return null;
  const words = t.split(/\s+/);
  if (words.length < 2 || words.length > 4) return null;
  const nameWords = words.filter((w) => !PARTICLES.has(ascii(w)));
  if (!nameWords.length || !nameWords.every((w) => /^\p{Lu}[\p{L}'’-]+$/u.test(w))) return null;
  if (words.some((w) => NOT_A_NAME.has(ascii(w)))) return null;
  return nameWords;
}

export type RedactionReport = { emails: number; phones: number; links: number; addresses: number; names: number };

/**
 * @param knownNames noms/prénoms déjà connus du compte (ex. prénom Clerk) : retirés partout dans le texte.
 */
export function redactIdentity(raw: string, knownNames: string[] = []): { text: RedactedText; report: RedactionReport } {
  const report: RedactionReport = { emails: 0, phones: 0, links: 0, addresses: 0, names: 0 };
  let text = raw;

  // 1. Indices de nom, relevés AVANT d'effacer les e-mails : la partie locale (« camille.durand@… ») trahit le nom.
  const nameTokens = new Set<string>();
  const addToken = (w: string) => {
    const a = ascii(w);
    if (a.length >= 3 && !PARTICLES.has(a) && !NOT_A_NAME.has(a)) nameTokens.add(a);
  };
  for (const m of text.matchAll(EMAIL)) m[0].split("@")[0].split(/[._%+\-\d]+/).forEach((p) => p && addToken(p));
  for (const k of knownNames) k.split(/[\s-]+/).forEach((p) => p && addToken(p));
  // Seules les premières lignes non vides servent à repérer l'en-tête (le nom y est presque toujours).
  const head = text.split("\n").filter((l) => l.trim()).slice(0, 6);
  for (const line of head) looksLikeName(line)?.forEach(addToken);

  // 2. Données directes à motifs.
  const strip = (re: RegExp, key: keyof RedactionReport) => {
    text = text.replace(re, () => {
      report[key]++;
      return " ";
    });
  };
  strip(EMAIL, "emails");
  strip(URL_LIKE, "links");
  strip(PHONE_FR, "phones");
  strip(PHONE_INTL, "phones");
  strip(STREET, "addresses");
  strip(POSTAL_CITY, "addresses");
  strip(BIRTH_LINE, "addresses");
  strip(BIRTH_DATE, "addresses");
  text = text.replace(LABEL_LINE, " ");

  // 3. Noms : chaque mot repéré est retiré partout, sans tenir compte des accents ni de la casse.
  if (nameTokens.size) {
    text = text.replace(wordRe, (w) => {
      if (nameTokens.has(ascii(w))) {
        report.names++;
        return "";
      }
      return w;
    });
  }

  // 4. Mise en forme : espaces multiples et lignes vides en trop.
  text = text.replace(/[ \t]{2,}/g, " ").replace(/^[ \t]+|[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  return { text: text as RedactedText, report };
}

/** Filet de sécurité final : une chaîne qui contient encore e-mail, téléphone ou lien est écartée. */
export function containsDirectIdentifier(s: string): boolean {
  return [EMAIL, URL_LIKE, PHONE_FR, PHONE_INTL].some((re) => {
    re.lastIndex = 0;
    return re.test(s);
  });
}
