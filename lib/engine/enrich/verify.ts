import { ascii } from "@/lib/onboarding/catalog";
import { domainOf } from "./url";

const DIRECTORIES = [
  "societe.com", "pappers.fr", "pagesjaunes.fr", "verif.com", "infogreffe.fr", "annuaire-entreprises.data.gouv.fr", "manageo.fr", "societe.ninja",
  "linkedin.com", "facebook.com", "instagram.com", "x.com", "twitter.com", "youtube.com", "indeed.com", "welcometothejungle.com", "kompass.com",
  "mappy.com", "yelp.fr", "google.com", "wikipedia.org", "hellowork.com", "francetravail.fr", "lefigaro.fr", "score3.fr", "b-reputation.com",
];
export const isDirectory = (url: string) => {
  const d = domainOf(url);
  return DIRECTORIES.some((x) => d === x || d.endsWith(`.${x}`));
};

const SEP = "[\\s.\\u00a0\\u202f-]?";

/** SIREN seul, dans un SIRET, ou dans un numéro de TVA français. */
export function containsSiren(text: string, siren: string): boolean {
  const digits = siren.split("").join(SEP);
  const bare = new RegExp(`(?<!\\d)${digits}(?:(?:${SEP}\\d){5})?(?!${SEP}\\d{5})(?!\\d)`);
  const vat = new RegExp(`FR${SEP}\\d{2}${SEP}${digits}(?!\\d)`, "i");
  return bare.test(text) || vat.test(text);
}

export type CompanyIdentity = { siren: string; name: string; enseigne: string | null; postcode: string | null; city: string | null };
export type Evaluation = { status: "found" | "ambiguous" | "not_found"; points: number; proofs: string[] };

const slug = (s: string) => ascii(s).replace(/\b(sas|sasu|sarl|sa|eurl|sci|snc|groupe|france)\b/g, "").replace(/[^a-z0-9]/g, "");

/**
 * Barème du §9.1. Décision du projet, plus stricte que le barème : « found » EXIGE le SIREN lu sur le site.
 * Le critère « résultat Google à moins de 300 m » n'existe pas : le field mask ne demande pas la position.
 */
export function evaluateCandidate(url: string, text: string, company: CompanyIdentity): Evaluation {
  if (isDirectory(url)) return { status: "not_found", points: 0, proofs: ["annuaire"] };
  const proofs: string[] = [];
  let points = 0;
  const hasSiren = containsSiren(text, company.siren);
  if (hasSiren) { points += 60; proofs.push("siren"); }
  const domain = slug(domainOf(url).split(".").slice(0, -1).join(""));
  if ([company.name, company.enseigne].some((n) => n && slug(n).length >= 3 && domain.includes(slug(n)))) { points += 20; proofs.push("domaine"); }
  if (company.postcode && new RegExp(`(?<!\\d)${company.postcode}(?!\\d)`).test(text)) { points += 15; proofs.push("code_postal"); }
  return { status: hasSiren ? "found" : points >= 30 ? "ambiguous" : "not_found", points, proofs };
}
