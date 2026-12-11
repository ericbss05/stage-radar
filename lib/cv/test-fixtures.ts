import JSZip from "jszip";

// CV INVENTÉS pour les tests : personnes, e-mails, numéros et adresses fictifs (domaine .invalid, numéros 01 00 00…).
// Aucun vrai CV ne doit jamais entrer dans le dépôt.

export const FAKE_CV_LINES = [
  "Léa Marchetti",
  "Étudiante en Master Marketing Digital",
  "lea.marchetti@exemple.invalid · 06 12 34 56 78",
  "12 rue des Lilas 21000 Dijon",
  "linkedin.com/in/lea-marchetti-exemple",
  "",
  "EXPÉRIENCE PROFESSIONNELLE",
  "Stagiaire marketing digital – Maison Exemple Conseil",
  "09/2024 - 02/2025",
  "Newsletters, SEO, reporting sous Excel et Canva pour un cabinet de conseil.",
  "Conseillère de vente chez Atelier Exemple",
  "juin 2023 – août 2023",
  "Accueil en magasin, relation client, négociation.",
  "",
  "FORMATION",
  "Master Marketing Digital, Université Exemple, 2025",
  "Licence Gestion, 2023",
  "",
  "COMPÉTENCES",
  "Prospection, Community management, Google Analytics, SQL",
  "",
  "LANGUES",
  "Français : langue maternelle",
  "Anglais : B2",
  "Espagnol : notions",
];
export const FAKE_CV_TEXT = FAKE_CV_LINES.join("\n");

/** DOCX minimal : une archive ZIP avec un document Word d'un paragraphe par ligne. */
export async function buildDocx(lines: string[] = FAKE_CV_LINES): Promise<Uint8Array> {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = lines.map((l) => `<w:p><w:r><w:t xml:space="preserve">${esc(l)}</w:t></w:r></w:p>`).join("");
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file("word/document.xml", `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`);
  return zip.generateAsync({ type: "uint8array" });
}

/** PDF minimal (police Helvetica, une ligne de texte par ligne), avec table de références valide. */
export function buildPdf(lines: string[] = FAKE_CV_LINES): Uint8Array {
  // Encodage WinAnsi : les accents du français passent en échappements octaux sur un octet.
  const enc = (s: string) =>
    [...s].map((ch) => {
      const c = ch.charCodeAt(0);
      if (ch === "(" || ch === ")" || ch === "\\") return "\\" + ch;
      return c < 128 ? ch : "\\" + c.toString(8).padStart(3, "0");
    }).join("");
  const content = ["BT", "/F1 11 Tf", "14 TL", "50 800 Td", ...lines.map((l) => `(${enc(l)}) Tj T*`), "ET"].join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Uint8Array.from(Buffer.from(pdf, "latin1"));
}

export const MIME_PDF = "application/pdf";
export const MIME_DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
