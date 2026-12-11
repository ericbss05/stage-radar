import type { RC } from "@/lib/store";
import { Spinner } from "@/components/Loading";
import { QUOTA } from "@/lib/data";

export interface Info { label: string; spin?: boolean; ok?: boolean; note?: string; fallback?: boolean }
export function lookupInfo(c: RC): Info | null {
  const L = c.lookup;
  if (!L) return null;
  const map: Record<string, Info> = {
    waiting: { label: "En attente", spin: true, note: "Recherche du décideur en cours." },
    running: { label: "En attente", spin: true, note: "Recherche du décideur en cours." },
    queued: { label: "En file d’attente", spin: true, note: `Reprise demain : tu as utilisé tes ${QUOTA} recherches du jour.` },
    ready: L.contact?.kind === "generic"
      ? { label: "Adresse générale trouvée", ok: true, note: "Aucun décideur identifié : ta candidature ira à l’adresse générale de l’entreprise (vérifiée)." }
      : { label: "Contact trouvé", ok: true },
    sent: { label: "Candidature envoyée", ok: true, note: `Le ${L.sentAt}.` },
    not_found: { label: "Aucun contact trouvé", note: "Ni décideur, ni adresse générale vérifiée.", fallback: true },
    no_site: { label: "Recherche impossible", note: "Aucun site web identifié pour cette entreprise.", fallback: true },
  };
  return map[L.state] ?? null;
}
export const targetOf = (c: RC, role: string) => (c.lookup && ["ready", "sent"].includes(c.lookup.state) && c.lookup.contact?.kind === "generic" ? "L’adresse générale de l’entreprise" : role);
export const StatusChip = ({ info }: { info: Info }) => (
  <span className="status">{info.spin ? <Spinner /> : info.ok ? <i className="size-1.5 rounded-full bg-accent-500" /> : null}{info.label}</span>
);
