import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { useUi } from "@/components/AppShell";
import { COMPS, scoreOf, titleFor } from "@/lib/data";
import { lookupInfo, StatusChip, targetOf } from "@/components/ContactStatus";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Fiche entreprise : plein écran, fenêtre en relief. */
export function Fiche() {
  const { selected, setSelected, byId, companies, famFor, toggleKeep, ignore } = useStore();
  const ui = useUi();
  const c = selected ? companies.find((x) => x.id === selected) ?? byId(selected) : undefined;
  useEffect(() => {
    if (!selected) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [selected, setSelected]);
  if (!c) return null;

  const role = titleFor(c, famFor(c)), info = lookupInfo(c), L = c.lookup;
  const site = c.site.status === "found" ? <p className="text-[15px]">https://{c.site.url}</p>
    : c.site.status === "pending" ? <Skeleton className="mt-2 h-4 w-2/3 bg-[var(--chip)]" />
    : c.site.status === "not_found" ? <p className="soft text-[14px]">Site introuvable.</p>
    : <p className="soft text-[14px]">Plusieurs sites possibles, à confirmer.</p>;

  return (
    <aside aria-label="Fiche entreprise" className="fixed inset-0 z-40 overflow-auto bg-white p-4 dark:bg-win">
      <button type="button" className="linkbtn mb-4" onClick={() => setSelected(null)}>← Retour</button>
      <div className="win mx-auto max-w-[520px]">
        <div className="p-6 sm:p-7">
          <h2 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.025em]">{c.name}</h2>
          <p className="soft mt-1 text-[14px]">{c.city} · {c.km} km · {c.naf}</p>
          {c.lbb && <p className="mt-3 flex items-center gap-2 text-[14px]"><i className="size-1.5 rounded-full bg-accent-500" />D’après France Travail, elle recrute souvent à cette période.</p>}
          <div className="mt-5">
            <div className="track" role="img" aria-label="Probabilité de recruter"><i style={{ left: `${Math.round(scoreOf(c) * 100)}%` }} /></div>
            <p className="soft mt-1.5 text-[12px]">Probabilité de recruter</p>
          </div>
          <details className="mt-3">
            <summary className="soft text-[13px] underline underline-offset-2">Pourquoi ce classement ?</summary>
            <ul className="mt-3 space-y-3">{COMPS.map(([k, l]) => <li key={k}><div className="flex justify-between text-[13px]"><span>{l}</span></div><div className="bar mt-1"><b style={{ width: `${Math.round(c.k[k] * 100)}%` }} /></div></li>)}</ul>
            <p className="soft mt-3 text-[12px]">Estimation par règles, pas une promesse.</p>
          </details>

          <div className="wline mt-6 border-t pt-5"><h3 className="text-[16px] font-medium">Site web</h3><div className="mt-1">{site}</div></div>

          <div className="wline mt-6 border-t pt-5">
            <h3 className="text-[16px] font-medium">Décideur</h3>
            {c.kept && <p className="soft mt-1 text-[14px]">{L && ["ready", "sent"].includes(L.state) ? "Tu écriras à" : "Poste ciblé"} : <b className="font-medium" style={{ color: "var(--fg)" }}>{targetOf(c, role)}</b></p>}
            {!c.kept ? <p className="soft mt-3 text-[14px]">La recherche démarre dès que tu gardes l’entreprise.</p> : info && (
              <>
                <p className="mt-3"><StatusChip info={info} /></p>
                {info.note && <p className="soft mt-2 text-[13px]">{info.note}</p>}
                {info.fallback && c.site.status === "found" && <div className="mt-3"><Button asChild variant="window" size="sm"><a href="#" onClick={(e) => e.preventDefault()}>Page contact du site</a></Button></div>}
                {L?.state === "ready" && <Button variant="window" className="mt-4" onClick={() => ui.openSend(c.id)}>Envoyer ma candidature</Button>}
              </>
            )}
          </div>

          <div className="wline mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <Button variant="windowChip" size="sm" aria-pressed={c.kept} onClick={() => toggleKeep(c.id)}>{c.kept ? "✓ Dans ma sélection" : "Garder"}</Button>
            <button type="button" className="linkbtn soft" onClick={() => { ignore(c.id); if (c.rstatus !== "ignored") setSelected(null); }}>{c.rstatus === "ignored" ? "Remettre dans la liste" : "Ignorer cette entreprise"}</button>
          </div>
        </div>
      </div>
    </aside>
  );
}
