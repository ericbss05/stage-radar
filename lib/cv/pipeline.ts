import { LocalCvAnalyzer } from "./analyze-local";
import { detectCvKind } from "./file";
import { extractText } from "./extract-text";
import { containsDirectIdentifier, redactIdentity, type RedactionReport } from "./redact";
import type { CvAnalyzer, CvFeatures } from "./types";

/** Dernier filet : aucune chaîne qui ressemble encore à un e-mail, un téléphone ou un lien ne sort du pipeline. */
function scrub(f: CvFeatures): CvFeatures {
  const ok = (s: string | null): s is string => !!s && !containsDirectIdentifier(s);
  const clean = (s: string | null) => (ok(s) ? s.trim().slice(0, 120) : null);
  return {
    skills: f.skills.filter(ok),
    tools: f.tools.filter(ok),
    domains: f.domains.filter(ok),
    languages: f.languages.filter((l) => ok(l.language)).map((l) => ({ language: l.language, level: clean(l.level) })),
    education: f.education.filter((e) => ok(e.degree)).map((e) => ({ degree: e.degree.trim().slice(0, 120), field: clean(e.field), endYear: e.endYear })),
    experiences: f.experiences
      .filter((x) => ok(x.title))
      .map((x) => ({ title: x.title.trim().slice(0, 120), sector: clean(x.sector), durationMonths: x.durationMonths, summary: clean(x.summary) })),
  };
}

export type CvPipelineResult = { features: CvFeatures; report: RedactionReport };

/**
 * Fichier → caractéristiques, tout en mémoire :
 *  1. contrôle du type et de la taille ; 2. extraction du texte ; 3. retrait des données directes ;
 *  4. analyse du texte expurgé UNIQUEMENT ; 5. dernier nettoyage.
 * Le fichier et le texte ne sont jamais écrits, ni dans la base, ni sur disque, ni dans les logs.
 */
export async function runCvPipeline(
  input: { bytes: Uint8Array; mime: string; knownNames?: string[] },
  analyzer: CvAnalyzer = new LocalCvAnalyzer(),
): Promise<CvPipelineResult> {
  const kind = detectCvKind(input.mime, input.bytes);
  const raw = await extractText(kind, input.bytes);
  const { text, report } = redactIdentity(raw, input.knownNames);
  const features = scrub(await analyzer.analyze(text));
  return { features, report };
}
