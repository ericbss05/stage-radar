import { describe, expect, it } from "vitest";
import { LocalCvAnalyzer } from "./analyze-local";
import { detectCvKind, CV_MAX_BYTES } from "./file";
import { extractText } from "./extract-text";
import { runCvPipeline } from "./pipeline";
import { redactIdentity } from "./redact";
import { buildDocx, buildPdf, FAKE_CV_TEXT, MIME_DOCX, MIME_PDF } from "./test-fixtures";
import { CvError } from "./types";

const FIXED_NOW = () => new Date("2026-12-11T12:00:00Z");

describe("retrait des données directes", () => {
  const { text, report } = redactIdentity(FAKE_CV_TEXT);

  it("retire e-mail, téléphone, adresse et lien de profil", () => {
    expect(text).not.toMatch(/@/);
    expect(text).not.toContain("exemple.invalid");
    expect(text).not.toMatch(/06 12 34 56 78|0612345678/);
    expect(text).not.toContain("rue des Lilas");
    expect(text).not.toContain("21000");
    expect(text.toLowerCase()).not.toContain("linkedin");
    expect(report).toMatchObject({ emails: 1, phones: 1, links: 1 });
    expect(report.addresses).toBeGreaterThanOrEqual(1);
  });

  it("retire le nom repéré dans l'en-tête, partout dans le texte", () => {
    expect(text).not.toContain("Marchetti");
    expect(text).not.toContain("Léa");
    expect(text.toLowerCase()).not.toContain("marchetti");
  });

  it("garde le contenu utile (postes, formation, compétences)", () => {
    expect(text).toContain("Stagiaire marketing digital");
    expect(text).toContain("Master Marketing Digital");
    expect(text).toContain("Prospection");
  });

  it("retire un nom connu du compte et le nom déduit de l'e-mail, même hors en-tête", () => {
    const r = redactIdentity("Profil\nAssistant commercial motivé\nRéférence : Mme Dubois\nthomas.dubois@exemple.invalid", ["Thomas"]).text;
    expect(r.toLowerCase()).not.toContain("thomas");
    expect(r.toLowerCase()).not.toContain("dubois");
  });

  it("reconnaît les formats de numéros usuels", () => {
    for (const phone of ["06.12.34.56.78", "+33 6 12 34 56 78", "0612345678", "+33612345678", "07-12-34-56-78"]) {
      expect(redactIdentity(`Contact ${phone} fin`).text, phone).not.toMatch(/\d{2}/);
    }
  });

  it("ne confond pas une période d'expérience avec un numéro", () => {
    expect(redactIdentity("09/2024 - 02/2025 Stage").text).toContain("09/2024");
  });
});

describe("analyse locale", () => {
  it("extrait compétences, outils, langues, études, domaines et expériences", async () => {
    const { text } = redactIdentity(FAKE_CV_TEXT);
    const f = await new LocalCvAnalyzer(FIXED_NOW).analyze(text);
    expect(f.skills).toEqual(expect.arrayContaining(["Prospection", "Community management", "SEO", "Reporting", "Négociation"]));
    expect(f.tools).toEqual(expect.arrayContaining(["Excel", "Canva", "SQL", "Google Analytics"]));
    expect(f.languages).toEqual(expect.arrayContaining([
      { language: "Français", level: "Natif" }, { language: "Anglais", level: "B2" }, { language: "Espagnol", level: "Notions" },
    ]));
    expect(f.education).toEqual(expect.arrayContaining([
      { degree: "Master", field: "Marketing", endYear: 2025 }, { degree: "Licence", field: "Gestion", endYear: 2023 },
    ]));
    expect(f.domains).toContain("Marketing et communication");
    const [stage, vente] = f.experiences;
    expect(stage).toMatchObject({ title: "Stagiaire marketing digital", durationMonths: 6, sector: "Conseil" });
    expect(vente).toMatchObject({ title: "Conseillère de vente", durationMonths: 3 });
  });

  it("n'emporte aucun nom d'employeur ni phrase recopiée du CV", async () => {
    const { text } = redactIdentity(FAKE_CV_TEXT);
    const json = JSON.stringify(await new LocalCvAnalyzer(FIXED_NOW).analyze(text));
    expect(json).not.toContain("Maison Exemple");
    expect(json).not.toContain("Atelier Exemple");
    expect(json).not.toContain("Université Exemple");
  });

  it("comprend aussi le style « période puis poste »", async () => {
    const text = ["EXPERIENCES", "03/2024 - 05/2024", "Assistant commercial", "Prospection téléphonique en magasin.", "2023 - 2024", "Vendeur", "Caisse."].join("\n");
    const f = await new LocalCvAnalyzer(FIXED_NOW).analyze(text as never);
    expect(f.experiences.map((x) => x.title)).toEqual(["Assistant commercial", "Vendeur"]);
    expect(f.experiences[0].durationMonths).toBe(3);
    expect(f.experiences[1].durationMonths).toBeNull(); // années seules : durée trop imprécise
  });

  it("est déterministe", async () => {
    const { text } = redactIdentity(FAKE_CV_TEXT);
    const a = new LocalCvAnalyzer(FIXED_NOW);
    expect(await a.analyze(text)).toEqual(await a.analyze(text));
  });

  it("renvoie des listes vides, sans planter, pour un texte sans structure", async () => {
    const f = await new LocalCvAnalyzer(FIXED_NOW).analyze("Bonjour ceci est un texte sans rien de particulier à extraire ici." as never);
    expect(f.experiences).toEqual([]);
    expect(f.skills).toEqual([]);
  });
});

describe("contrôle du fichier", () => {
  it("refuse un autre format, même avec un nom en .pdf", () => {
    expect(() => detectCvKind("image/png", new Uint8Array([1, 2, 3]))).toThrowError(CvError);
    expect(() => detectCvKind(MIME_PDF, new TextEncoder().encode("MZ ceci est un exécutable"))).toThrowError(/PDF et DOCX/);
    expect(() => detectCvKind("application/msword", new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).toThrowError(/PDF et DOCX/);
  });
  it("refuse un DOCX qui n'en est pas un (zip quelconque)", () => {
    expect(() => detectCvKind(MIME_DOCX, new Uint8Array([0x50, 0x4b, 3, 4, 0, 0]))).toThrowError(CvError);
  });
  it("refuse plus de 10 Mo et un fichier vide", () => {
    expect(() => detectCvKind(MIME_PDF, new Uint8Array(CV_MAX_BYTES + 1))).toThrowError(/10 Mo/);
    expect(() => detectCvKind(MIME_PDF, new Uint8Array(0))).toThrowError(/vide/);
  });
  it("accepte un vrai PDF et un vrai DOCX", async () => {
    expect(detectCvKind(MIME_PDF, buildPdf())).toBe("pdf");
    expect(detectCvKind(MIME_DOCX, await buildDocx())).toBe("docx");
  });
});

describe("pipeline complet (CV fictifs)", () => {
  it("DOCX : extrait des caractéristiques sans identité", async () => {
    const { features, report } = await runCvPipeline({ bytes: await buildDocx(), mime: MIME_DOCX });
    expect(features.skills).toContain("Prospection");
    expect(features.experiences.length).toBeGreaterThanOrEqual(2);
    expect(report.emails).toBe(1);
    const json = JSON.stringify(features);
    for (const secret of ["Marchetti", "Léa", "exemple.invalid", "06 12", "Lilas", "linkedin"]) expect(json).not.toContain(secret);
  });

  it("PDF : même résultat qu'avec le DOCX", async () => {
    const pdf = await runCvPipeline({ bytes: buildPdf(), mime: MIME_PDF });
    const docx = await runCvPipeline({ bytes: await buildDocx(), mime: MIME_DOCX });
    expect(pdf.features.skills).toEqual(docx.features.skills);
    expect(pdf.features.tools).toEqual(docx.features.tools);
    expect(pdf.features.education).toEqual(docx.features.education);
    expect(JSON.stringify(pdf.features)).not.toContain("Marchetti");
  });

  it("un PDF sans texte est refusé clairement", async () => {
    await expect(extractText("pdf", buildPdf(["", ""]))).rejects.toThrowError(/texte lisible/);
  });

  it("un fichier corrompu donne une erreur fixe qui ne cite aucun contenu", async () => {
    const broken = new TextEncoder().encode("%PDF-1.4 Léa Marchetti lea.marchetti@exemple.invalid contenu abîmé");
    const err = await runCvPipeline({ bytes: broken, mime: MIME_PDF }).catch((e) => e);
    expect(err).toBeInstanceOf(CvError);
    expect(err.message).not.toMatch(/Marchetti|exemple/);
  });

  it("n'appelle que l'analyseur fourni, et uniquement avec du texte expurgé", async () => {
    let received = "";
    await runCvPipeline({ bytes: buildPdf(), mime: MIME_PDF }, { analyze: async (t) => ((received = t), { skills: [], tools: [], domains: [], languages: [], education: [], experiences: [] }) });
    expect(received).toContain("Prospection");
    expect(received).not.toMatch(/@|Marchetti|06 12/);
  });
});
