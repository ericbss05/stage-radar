import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

/**
 * Chiffrement applicatif des données sensibles (email et prénom de décideur).
 * AES-256-GCM, clé de 32 octets fournie par DATA_ENCRYPTION_KEY (base64), nonce aléatoire de 12 octets
 * par valeur. Format stocké : « v1:<base64(nonce | texte chiffré | tag)> ». Le préfixe de version
 * permet de changer d'algorithme ou de clé plus tard.
 */

const VERSION = "v1";
const NONCE_BYTES = 12;
const TAG_BYTES = 16;

function loadKey(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY;
  if (!raw) throw new Error("DATA_ENCRYPTION_KEY est manquante (voir .env.example).");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) {
    throw new Error("DATA_ENCRYPTION_KEY doit faire 32 octets une fois décodée de base64 (openssl rand -base64 32).");
  }
  return key;
}

/** Chiffre une chaîne. Deux appels sur la même valeur donnent des résultats différents (nonce aléatoire). */
export function encrypt(plaintext: string): string {
  const nonce = randomBytes(NONCE_BYTES);
  const cipher = createCipheriv("aes-256-gcm", loadKey(), nonce);
  const body = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return `${VERSION}:${Buffer.concat([nonce, body, cipher.getAuthTag()]).toString("base64")}`;
}

/** Déchiffre une valeur produite par `encrypt`. Lève une erreur si elle a été modifiée ou si la clé est mauvaise. */
export function decrypt(payload: string): string {
  const [version, data] = payload.split(":");
  if (version !== VERSION || !data) throw new Error("Format de valeur chiffrée inconnu.");
  const buf = Buffer.from(data, "base64");
  if (buf.length < NONCE_BYTES + TAG_BYTES) throw new Error("Valeur chiffrée trop courte.");
  const nonce = buf.subarray(0, NONCE_BYTES);
  const tag = buf.subarray(buf.length - TAG_BYTES);
  const body = buf.subarray(NONCE_BYTES, buf.length - TAG_BYTES);
  const decipher = createDecipheriv("aes-256-gcm", loadKey(), nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
}

/**
 * Empreinte stable d'un email pour la liste d'opposition : HMAC-SHA256 avec une clé dérivée (HKDF)
 * de la clé de chiffrement. Sans la clé, impossible de retrouver l'email par force brute sur un dictionnaire.
 */
export function hashEmail(email: string): string {
  const key = Buffer.from(hkdfSync("sha256", loadKey(), "", "stage-radar:email-hash", 32));
  return createHmac("sha256", key).update(email.trim().toLowerCase()).digest("hex");
}
