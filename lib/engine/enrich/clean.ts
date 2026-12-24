import { MAX_SOURCE_CHARS } from "../config";
import { sha256 } from "../spec";

/** Retire images, URL des liens, lignes de cookies et répétitions ; tronque (≈ 3 000 tokens). */
export function cleanMarkdown(pages: readonly string[], max = MAX_SOURCE_CHARS): string {
  const seen = new Set<string>();
  const perPage = Math.floor(max / Math.max(1, pages.length));
  return pages
    .map((md) =>
      md
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l && !/cookies?\b|consentement|tout accepter|tout refuser/i.test(l) && !seen.has(l) && seen.add(l))
        .join("\n")
        .slice(0, perPage),
    )
    .join("\n\n");
}

export const contentHash = (text: string) => sha256(text);
