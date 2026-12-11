import { useEffect, useRef } from "react";
import { useStore, type RC } from "@/lib/store";
import { useUi } from "@/components/AppShell";
import { Fiche } from "@/components/Fiche";
import { Button } from "@/components/ui/button";
import { Spinner, CompanyCardSkeleton, SwipeCardSkeleton } from "@/components/Loading";
import { lookupInfo, StatusChip, targetOf } from "@/components/ContactStatus";
import { Card } from "@/components/ui/card";
import { QUOTA, logoSvg, monthFr, posteLabel, titleFor } from "@/lib/data";

function reasons(c: RC, city: string) {
  const r: string[] = [];
  if (c.lbb) r.push("Selon France Travail, elle recrute souvent à cette période.");
  if (c.k.fit >= 0.8) r.push("Son secteur correspond aux postes que tu vises.");
  else if (c.k.fit >= 0.6) r.push("Son secteur peut accueillir tes postes.");
  if (c.k.dist >= 0.8) r.push(`À ${c.km} km de ${city}, bien dans ton rayon.`);
  if (c.k.size >= 0.7) r.push(`Taille adaptée à un stage (${c.size} salariés).`);
  return (r.length ? r : [`À ${c.km} km de ${city}, dans ton rayon.`]).slice(0, 3);
}

function SwipeCard({ c, next, city, onMore, onDecide }: { c: RC; next?: boolean; city: string; onMore?: () => void; onDecide?: (d: "left" | "right", el: HTMLElement) => void }) {
  const ref = useRef<HTMLElement>(null);
  const drag = useRef<{ x0: number; dx: number } | null>(null);
  const stamps = (dx: number) => {
    const el = ref.current; if (!el) return;
    const k = Math.min(Math.abs(dx) / 100, 1);
    (el.querySelector(".stamp-keep") as HTMLElement).style.opacity = String(dx > 0 ? k : 0);
    (el.querySelector(".stamp-skip") as HTMLElement).style.opacity = String(dx < 0 ? k : 0);
  };
  return (
    <article
      ref={ref} data-id={c.id} aria-label={c.name} aria-hidden={next || undefined}
      className={"swipe-card " + (next ? "next" : "top")}
      onPointerDown={(e) => { if (next || (e.target as HTMLElement).closest("button")) return; drag.current = { x0: e.clientX, dx: 0 }; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.classList.add("dragging"); }}
      onPointerMove={(e) => { const d = drag.current; if (!d) return; d.dx = e.clientX - d.x0; e.currentTarget.style.transform = `translateX(${d.dx}px) rotate(${d.dx / 18}deg)`; stamps(d.dx); }}
      onPointerUp={(e) => end(e.currentTarget)} onPointerCancel={(e) => end(e.currentTarget)}
    >
      <span className="stamp stamp-keep">Garder</span><span className="stamp stamp-skip">Ignorer</span>
      <div className="flex items-center gap-4">
        <img className="logo" src={logoSvg(c)} alt="" width={56} height={56} />
        <div className="min-w-0"><h2 className="text-[21px] font-semibold leading-[1.15] tracking-[-0.025em]">{c.name}</h2><p className="muted mt-0.5 text-[14px]">{c.city} · {c.km} km</p></div>
      </div>
      <p className="mt-6 text-[16px] leading-[1.45]">{c.desc}</p>
      <p className="muted mt-7 text-[13px] font-medium">Pourquoi elle est dans ton radar</p>
      <ul className="mt-2 space-y-2 text-[15px]">{reasons(c, city).map((t) => <li key={t} className="flex gap-2.5"><i className="mt-[9px] size-1.5 shrink-0 rounded-full bg-accent-500" /><span>{t}</span></li>)}</ul>
      {!next && <button type="button" className="linkbtn mt-auto self-start" onClick={onMore}>Plus de détails</button>}
    </article>
  );
  function end(el: HTMLElement) {
    const d = drag.current; if (!d) return; drag.current = null; el.classList.remove("dragging");
    if (Math.abs(d.dx) > 110) onDecide?.(d.dx > 0 ? "right" : "left", el);
    else { el.style.transform = ""; stamps(0); }
  }
}

function DeckOverlay() {
  const { undecided, companies, deckDismissed, setDeckDismissed, decide, undo, histLen, P, setSelected, selected } = useStore();
  const busy = useRef(false);
  const live = useRef<HTMLParagraphElement>(null);
  const show = !deckDismissed && companies.length > 0 && undecided.length > 0;

  const go = (dir: "left" | "right", el?: HTMLElement | null) => {
    if (busy.current || !undecided[0]) return;
    busy.current = true;
    const name = undecided[0].name;
    const finish = () => { decide(dir); busy.current = false; if (live.current) live.current.textContent = `${dir === "right" ? "Gardée" : "Ignorée"} : ${name}`; };
    el = el ?? document.querySelector<HTMLElement>("#deck .swipe-card.top");
    if (el && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.transition = "transform .25s, opacity .25s"; el.style.transform = `translateX(${dir === "right" ? 700 : -700}px) rotate(${dir === "right" ? 25 : -25}deg)`; el.style.opacity = "0";
      setTimeout(finish, 230);
    } else finish();
  };
  useEffect(() => {
    if (!show || selected) return;
    const k = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      if (e.key === "Escape") return setDeckDismissed(true);
      if (/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === "ArrowRight") go("right"); else if (e.key === "ArrowLeft") go("left");
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  });
  if (!show) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="deck-title"
      className="fixed inset-x-0 bottom-16 top-0 z-[35] flex items-start justify-center overflow-auto bg-white/55 p-5 backdrop-blur-[14px] dark:bg-win/55 lg:bottom-2 lg:left-64 lg:right-2 lg:top-2 lg:rounded-[20px]">
      <div className="m-auto w-full max-w-[460px]">
        <div className="flex items-start justify-between gap-3">
          <div><h2 id="deck-title" className="text-[20px] font-semibold tracking-[-0.022em]">Nouvelles entreprises</h2><p className="muted text-[14px] tabular-nums">{undecided.length} à trier</p></div>
          <button type="button" className="linkbtn" onClick={() => setDeckDismissed(true)}>Plus tard</button>
        </div>
        <div id="deck" className="deck">
          {undecided[1] && <SwipeCard key={undecided[1].id + "n"} c={undecided[1]} next city={P.city} />}
          <SwipeCard key={undecided[0].id} c={undecided[0]} city={P.city} onMore={() => setSelected(undecided[0].id)} onDecide={go} />
        </div>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="glass" onClick={() => go("left")}>Ignorer</Button>
          <button type="button" className="linkbtn disabled:opacity-40" disabled={!histLen} onClick={undo}>Annuler</button>
          <Button onClick={() => go("right")}>Garder</Button>
        </div>
        <p className="muted mt-4 text-center text-[13px]">Glisse à droite pour garder, à gauche pour ignorer. Sur ordinateur : flèches ← et →.</p>
        <p ref={live} className="sr-only" aria-live="polite" />
      </div>
    </div>
  );
}

export default function Radar() {
  const { companies, stage, kept, ignored, undecided, dayUsed, P, famFor, restoreIgnored, setDeckDismissed, setSelected, deckDismissed, toggleKeep } = useStore();
  const ui = useUi();
  const total = companies.length, done = companies.filter((c) => c.site.status !== "pending").length;
  const overlay = !deckDismissed && total > 0 && undecided.length > 0;
  const discovering = stage === "discovery" || stage === "idle";

  return (
    <>
      <main id="contenu" {...(overlay ? { inert: "" } : {})} className="mx-auto max-w-[1040px] px-5 pb-28 pt-2 sm:px-8 lg:pb-14 lg:pt-10">
        <section aria-labelledby="t-radar">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h1 id="t-radar" className="h1">Ta sélection</h1>
            <p className="muted text-[14px] tabular-nums" aria-live="polite"><b className="font-medium text-ink dark:text-white">{Math.max(0, QUOTA - dayUsed)}</b> contact{QUOTA - dayUsed > 1 ? "s" : ""} restant{QUOTA - dayUsed > 1 ? "s" : ""} aujourd’hui</p>
          </div>
          <p className="muted mt-2 text-[15px]">{P.type} · {P.months} · à partir de {monthFr(P.start.slice(0, 7))} · {P.city}, {P.radius} km · {P.jobs.map(posteLabel).join(", ")}</p>
          <p className="muted mt-4 flex items-center gap-2 text-[14px]" aria-live="polite">
            {discovering ? <><Spinner />Recherche des entreprises autour de toi…</>
              : stage === "qualified" ? <><Spinner />Classement prêt · recherche des sites web {done} / {total}</>
              : undecided.length ? null : "Tout est trié. De nouvelles entreprises arrivent après chaque rafraîchissement nocturne."}
          </p>
          {undecided.length > 0 && <Button size="sm" className="mt-4" onClick={() => setDeckDismissed(false)}>{undecided.length} nouvelle{undecided.length > 1 ? "s" : ""} à trier</Button>}

          <ul className="mt-8 space-y-3">
            {discovering && [0, 1, 2].map((i) => <li key={i}><CompanyCardSkeleton /></li>)}
            {kept.map((c) => {
              const role = titleFor(c, famFor(c)), info = lookupInfo(c), ready = c.lookup?.state === "ready";
              return (
                <li key={c.id} className="card animate-rise p-5">
                  <div className="flex items-start gap-4">
                    <img className="logo" src={logoSvg(c)} alt="" width={56} height={56} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[17px] font-semibold tracking-[-0.02em]">{c.name}</p>
                      <p className="muted text-[13px]">{c.city} · {c.km} km</p>
                      <p className="mt-2 text-[14px]"><span className="muted">{c.lookup && ["ready", "sent"].includes(c.lookup.state) ? "Tu écriras à :" : "Poste ciblé :"}</span> {targetOf(c, role)}</p>
                      {info && <><p className="mt-2"><StatusChip info={info} /></p>{info.note && <p className="muted mt-1.5 text-[13px]">{info.note}</p>}</>}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
                    {ready && <Button size="sm" onClick={() => ui.openSend(c.id)}>Envoyer ma candidature</Button>}
                    <button type="button" className="linkbtn" onClick={() => setSelected(c.id)}>Voir la fiche</button>
                    <button type="button" className="linkbtn" onClick={() => toggleKeep(c.id)}>Retirer</button>
                  </div>
                </li>
              );
            })}
          </ul>
          {!discovering && kept.length === 0 && total > 0 && (
            <Card className="mt-8 p-6"><p className="text-[16px] font-medium">Ta sélection est vide.</p><p className="muted mt-1 text-[14px]">Glisse à droite les entreprises qui t’intéressent : elles apparaîtront ici.</p></Card>
          )}
          {ignored.length > 0 && <p className="muted mt-6 text-[14px]">{ignored.length} entreprise{ignored.length > 1 ? "s" : ""} ignorée{ignored.length > 1 ? "s" : ""} · <button type="button" className="linkbtn" onClick={restoreIgnored}>Les revoir</button></p>}
        </section>
      </main>

      {discovering && (
        <div role="status" aria-label="Recherche des entreprises" className="fixed inset-x-0 bottom-16 top-0 z-[35] flex items-start justify-center overflow-auto bg-white/55 p-5 backdrop-blur-[14px] dark:bg-win/55 lg:bottom-2 lg:left-64 lg:right-2 lg:top-2 lg:rounded-[20px]">
          <div className="m-auto w-full max-w-[460px]"><h2 className="text-[20px] font-semibold tracking-[-0.022em]">Nouvelles entreprises</h2><p className="muted text-[14px]">Recherche en cours…</p><div className="deck"><SwipeCardSkeleton /></div></div>
        </div>
      )}
      <DeckOverlay />
      <Fiche />
    </>
  );

}
