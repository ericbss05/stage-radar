import { AwsClient } from "aws4fetch";
import sharp from "sharp";
import { sha256 } from "../spec";
import type { Fetch } from "../http";
import { isPublicHttpUrl } from "./url";

export interface ScreenshotStorage {
  put(key: string, bytes: Uint8Array): Promise<void>;
  delete(key: string): Promise<void>;
}

/** Cloudflare R2 (API S3). Null si non configuré : aucune capture n'est alors demandée. */
export function r2Storage(env: Record<string, string | undefined> = process.env, fetchImpl: Fetch = fetch): ScreenshotStorage | null {
  const { R2_ACCOUNT_ID: account, R2_ACCESS_KEY_ID: id, R2_SECRET_ACCESS_KEY: secret, R2_BUCKET: bucket } = env;
  if (!account || !id || !secret || !bucket) return null;
  const aws = new AwsClient({ accessKeyId: id, secretAccessKey: secret, service: "s3", region: "auto" });
  const url = (key: string) => `https://${account}.r2.cloudflarestorage.com/${bucket}/${key}`;
  const send = async (key: string, init: RequestInit) => {
    const res = await fetchImpl(await aws.sign(url(key), init));
    if (!res.ok) throw new Error(`Stockage : réponse ${res.status}`);
  };
  return {
    put: (key, bytes) => send(key, { method: "PUT", body: bytes as BodyInit, headers: { "Content-Type": "image/webp" } }),
    delete: (key) => send(key, { method: "DELETE" }),
  };
}

const MAX_BYTES = 10 * 1024 * 1024;

/** Télécharge tout de suite (l'URL Firecrawl expire sous 24 h), convertit en WebP, range sous siren/hash.webp. */
export async function storeScreenshot(storage: ScreenshotStorage, siren: string, url: string, fetchImpl: Fetch = fetch): Promise<string | null> {
  if (!isPublicHttpUrl(url)) return null;
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Capture : réponse ${res.status}`);
  const raw = Buffer.from(await res.arrayBuffer());
  if (raw.length > MAX_BYTES) return null;
  const webp = await sharp(raw).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
  const key = `${siren}/${sha256(webp.toString("base64")).slice(0, 32)}.webp`;
  await storage.put(key, webp);
  return key;
}
