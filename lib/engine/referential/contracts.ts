import type { Source } from "../types";

/** Quelles sources appeler selon le contrat (§4.1) : une table, pas des `if` dispersés. */
export const CONTRACT_SOURCES: Record<"stage" | "alternance", readonly Source[]> = {
  alternance: ["lba", "lbb", "sirene"],
  stage: ["lbb", "sirene"],
};
