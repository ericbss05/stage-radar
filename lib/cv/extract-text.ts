import { CvError } from "./types";

const MAX_PAGES = 15;
const MAX_CHARS = 120_000; // un CV tient dans quelques milliers de caractères : au-delà, ce n'est pas un CV

/**
 * Texte brut d'un PDF ou d'un DOCX, en mémoire, sans IA. Les erreurs des bibliothèques sont avalées :
 * elles pourraient citer un extrait du document, et on ne journalise jamais le contenu d'un CV.
 */
export async function extractText(kind: "pdf" | "docx", bytes: Uint8Array): Promise<string> {
  let text: string;
  try {
    text = kind === "pdf" ? await pdfText(bytes) : await docxText(bytes);
  } catch (e) {
    if (e instanceof CvError) throw e;
    throw new CvError("unreadable");
  }
  text = text.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
  if (text.length < 40) throw new CvError("no_text");
  if (text.length > MAX_CHARS) throw new CvError("too_long");
  return text;
}

async function pdfText(bytes: Uint8Array): Promise<string> {
  const { getDocumentProxy, extractText: pdfExtract } = await import("unpdf");
  // Copie : pdf.js « consomme » le tampon qu'on lui donne.
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  if (pdf.numPages > MAX_PAGES) throw new CvError("too_long");
  const { text } = await pdfExtract(pdf, { mergePages: true });
  return text;
}

async function docxText(bytes: Uint8Array): Promise<string> {
  const mammoth = await import("mammoth");
  const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
  return value;
}
