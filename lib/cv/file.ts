import { CvError } from "./types";

export const CV_MAX_BYTES = 10 * 1024 * 1024;

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const CV_ACCEPT = `application/pdf,${DOCX_MIME},.pdf,.docx`;

const ascii = (b: Uint8Array, from: number, len: number) => String.fromCharCode(...b.subarray(from, from + len));

/**
 * Vérification SERVEUR du type : le MIME annoncé par le navigateur ne suffit pas (il vient du client),
 * on contrôle aussi les premiers octets. Un .exe renommé en .pdf est refusé.
 */
export function detectCvKind(mime: string, bytes: Uint8Array): "pdf" | "docx" {
  if (bytes.byteLength === 0) throw new CvError("empty");
  if (bytes.byteLength > CV_MAX_BYTES) throw new CvError("too_large");
  if (mime === "application/pdf") {
    if (ascii(bytes, 0, 1024).includes("%PDF-")) return "pdf";
    throw new CvError("bad_type");
  }
  if (mime === DOCX_MIME) {
    // Un DOCX est une archive ZIP (« PK\x03\x04 ») qui contient word/document.xml (nom en clair dans l'annuaire du ZIP).
    const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 3 && bytes[3] === 4;
    if (isZip && Buffer.from(bytes).includes("word/document.xml")) return "docx";
    throw new CvError("bad_type");
  }
  throw new CvError("bad_type");
}
