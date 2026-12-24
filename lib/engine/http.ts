export class ApiError extends Error {
  constructor(readonly provider: string, readonly status: number) {
    // Jamais d'URL ni de corps dans le message : ils peuvent contenir des paramètres ou des secrets.
    super(`${provider} : réponse ${status}`);
    this.name = "ApiError";
  }
}
export class RateLimitedError extends ApiError {
  constructor(provider: string, status: number, readonly retryAfterSec: number) {
    super(provider, status);
    this.name = "RateLimitedError";
  }
}

export type Fetch = typeof fetch;

/** 429 et 419 (La bonne alternance, à vérifier) sont traités comme un dépassement de débit. */
export function retryAfterSeconds(headers: Headers, now = Date.now()): number {
  const direct = Number(headers.get("retry-after"));
  if (direct > 0) return Math.ceil(direct);
  const reset = Number(headers.get("x-ratelimit-reset"));
  if (reset > 0) {
    // Unité non documentée : horodatage (ms ou s) ou nombre de secondes.
    const s = reset > 1e12 ? (reset - now) / 1000 : reset > 1e9 ? reset - now / 1000 : reset;
    if (s > 0) return Math.min(Math.ceil(s), 3600);
  }
  return 60;
}

export async function requestJson(provider: string, fetchImpl: Fetch, url: string, init: RequestInit = {}, opts: { emptyOn404?: boolean } = {}): Promise<unknown> {
  const res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(45_000), cache: "no-store" });
  if (res.status === 429 || res.status === 419) throw new RateLimitedError(provider, res.status, retryAfterSeconds(res.headers));
  if (res.status === 404 && opts.emptyOn404) return null;
  if (!res.ok) throw new ApiError(provider, res.status);
  return res.json();
}

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} est manquante (voir .env.example).`);
  return v;
}
