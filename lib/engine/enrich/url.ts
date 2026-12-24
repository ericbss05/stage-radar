/** Les URL viennent d'API tierces : on refuse tout ce qui pourrait viser notre propre réseau. */
export function isPublicHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (!["http:", "https:"].includes(u.protocol) || u.username || u.password || (u.port && !["80", "443"].includes(u.port))) return false;
    const h = u.hostname.toLowerCase();
    return h.includes(".") && !h.startsWith("[") && !/^[\d.]+$/.test(h) && !/(^|\.)(localhost|local|internal|lan|home\.arpa)$/.test(h);
  } catch {
    return false;
  }
}

export function normalizeSiteUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const url = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
  return isPublicHttpUrl(url) ? new URL(url).toString() : null;
}

export const domainOf = (url: string) => new URL(url).hostname.replace(/^www\./, "").toLowerCase();
