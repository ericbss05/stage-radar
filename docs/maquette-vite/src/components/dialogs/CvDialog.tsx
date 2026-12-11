import { useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Loading, Spinner } from "@/components/Loading";
import { useStore } from "@/lib/store";
import type { CvData } from "@/lib/data";
import { cn } from "@/lib/utils";

const SECS: [keyof CvData, string][] = [["formation", "Formation"], ["experiences", "Expériences"], ["skills", "Compétences"], ["langs", "Langues"]];

export function CvDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { cv, P, startAnalysis, resetCv, removeCvItem, setConsent } = useStore();
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (f.type !== "application/pdf") return setMsg("Le CV doit être un PDF.");
    if (f.size > 5 * 1024 * 1024) return setMsg("5 Mo maximum.");
    setConsent("cv", true); startAnalysis(f.name);
    setMsg("CV ajouté. Ton identité est retirée avant l’analyse par l’IA (consentement modifiable dans Paramètres › Confidentialité).");
  };
  const steps = ["Lecture du CV", "Retrait de l’identité (nom, email, téléphone, adresse)", "Extraction des expériences et des compétences"];
  const d = cv.data;
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setMsg(""); }}>
      <DialogContent className="flex h-[min(680px,calc(100dvh-24px))] max-w-[720px] flex-col overflow-hidden">
        <div className="flex items-start justify-between gap-3 p-6 pb-3 sm:px-7"><DialogTitle>Mon CV</DialogTitle><button type="button" className="linkbtn" onClick={() => onOpenChange(false)}>Fermer</button></div>
        <div className="flex-1 overflow-auto px-6 pb-7 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-panel p-4 dark:bg-white/[.06]">
            <p className="min-w-0 text-[15px] font-medium">{!P.cv ? "Aucun CV" : cv.state === "analyzing" ? `${P.cv} · analyse en cours…` : `${P.cv} · analysé le ${cv.at}`}</p>
            <div className="flex items-center gap-4">
              <Button size="sm" onClick={() => file.current?.click()}>{P.cv ? "Remplacer" : "Ajouter un CV"}</Button>
              <input ref={file} type="file" accept="application/pdf" className="sr-only" onChange={onFile} aria-label="Choisir un CV au format PDF" />
              {P.cv && <button type="button" className="linkbtn" onClick={() => { resetCv(); setMsg("CV supprimé, ainsi que les informations qui en avaient été extraites."); }}>Supprimer</button>}
            </div>
          </div>
          <p className="mt-3 text-[14px]" role="status" aria-live="polite">{msg}</p>
          <div className="mt-4">
            {cv.state === "none" && <p className="muted text-[15px]">Ajoute un PDF : on retire ton identité, puis on en extrait ton parcours et tes compétences pour mieux classer les entreprises.</p>}
            {cv.state === "analyzing" && (
              <div>
                <ol className="space-y-3 text-[15px]" aria-live="polite">
                  {steps.map((x, i) => <li key={x} className={cn("flex items-center gap-3", i > cv.step && "muted")}><span className="w-4 text-center">{i < cv.step ? "✓" : i === cv.step ? <Spinner /> : "·"}</span>{x}</li>)}
                </ol>
                <div className="mt-8 space-y-6" aria-hidden="true">
                  {[0, 1, 2].map((i) => <div key={i} className="space-y-3"><Skeleton className="h-4 w-28" /><Skeleton className="h-12 w-full" /><Skeleton className="h-4 w-2/3" /></div>)}
                </div>
              </div>
            )}
            {cv.state === "done" && d && (
              <>
                <p className="muted text-[14px]">Ce qu’on a retenu de ton CV, utilisé pour classer les entreprises. Retire ce qui est faux.</p>
                {SECS.map(([k, label]) => {
                  const items = d[k] as unknown[];
                  return (
                    <section key={k} className="set-sec"><h3 className="text-[16px] font-medium">{label}</h3>
                      <div className="mt-3">
                        {!items.length ? <p className="muted text-[14px]">Rien de retenu.</p>
                          : k === "skills" || k === "langs" ? (
                            <div className="flex flex-wrap gap-2">{(items as string[]).map((t, i) => <span key={t} className="pill">{t}<button type="button" className="ml-0.5 cursor-pointer px-1" aria-label={`Retirer ${t}`} onClick={() => removeCvItem(k, i)}>×</button></span>)}</div>
                          ) : (
                            <ul className="space-y-3">{(items as { t: string; m: string; d?: string }[]).map((it, i) => (
                              <li key={it.t} className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-[15px] font-medium">{it.t}</p><p className="muted text-[13px]">{it.m}</p>{it.d && <p className="mt-0.5 text-[14px]">{it.d}</p>}</div>
                                <button type="button" className="linkbtn shrink-0" onClick={() => removeCvItem(k, i)}>Retirer</button></li>))}</ul>
                          )}
                      </div></section>
                  );
                })}
                <p className="muted mt-2 text-[12px] leading-[1.5]">Sont conservés : ces informations, sans ton nom, ton email, ton téléphone ni ton adresse, et sans les noms de tes écoles et employeurs. Ton fichier d’origine est gardé chiffré pour être joint à tes candidatures, si tu l’autorises dans Paramètres. Supprimer ton CV efface les deux.</p>
                <Button variant="glass" size="sm" className="mt-4" onClick={() => P.cv && startAnalysis(P.cv)}>Relancer l’analyse</Button>
              </>
            )}
          </div>
          {cv.state === "none" && <Loading className="hidden" />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
