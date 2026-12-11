import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PostePicker } from "@/components/PostePicker";
import { useStore } from "@/lib/store";
import { DUREES, SECTEURS } from "@/lib/data";
import { cn } from "@/lib/utils";

export const chip = "inline-flex h-9 cursor-pointer items-center rounded-full bg-panel px-4 text-[14px] font-medium dark:bg-white/10 peer-checked:bg-ink peer-checked:text-white dark:peer-checked:bg-white dark:peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2";

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { P, setProfile } = useStore();
  const [f, setF] = useState(P);
  const [msg, setMsg] = useState("");
  useEffect(() => { if (open) { setF(P); setMsg(""); } }, [open, P]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.jobs.length) return setMsg("Choisis au moins un poste.");
    if (!f.city.trim()) return setMsg("Indique une ville.");
    setProfile({ ...f, city: f.city.trim() });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[600px]">
        <form onSubmit={submit} noValidate className="space-y-6 p-6 sm:p-7">
          <DialogTitle>Modifier ma recherche</DialogTitle>
          <div>
            <span className="mb-2 block text-[14px] font-medium">Type de recherche</span>
            <div role="radiogroup" className="inline-flex rounded-full bg-panel p-1 shadow-[inset_0_1px_3px_rgb(11_11_12/.12)] dark:bg-white/10 dark:shadow-none">
              {["Stage", "Alternance"].map((t) => (
                <label key={t}><input className="peer sr-only" type="radio" name="ptype" checked={f.type === t} onChange={() => setF({ ...f, type: t })} />
                  <span className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[14px] font-medium peer-checked:bg-white peer-checked:shadow-[0_0_0_1px_rgb(11_11_12/.06),0_2px_6px_-2px_rgb(11_11_12/.2)] dark:peer-checked:bg-white dark:peer-checked:text-ink">{t}</span></label>
              ))}
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><span className="mb-2 block text-[14px] font-medium">Durée</span>
              <div className="flex flex-wrap gap-2">{DUREES.map((d) => (<label key={d}><input className="peer sr-only" type="radio" name="pdur" checked={f.months === d} onChange={() => setF({ ...f, months: d })} /><span className={chip}>{d}</span></label>))}</div></div>
            <div><Label htmlFor="p-start">Début souhaité</Label><Input id="p-start" type="date" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value || f.start })} /></div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><Label htmlFor="p-city">Ville</Label><Input id="p-city" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} autoComplete="off" /></div>
            <div><Label htmlFor="p-radius">Rayon : <output className="tabular-nums">{f.radius} km</output></Label>
              <input id="p-radius" type="range" min={5} max={100} step={5} value={f.radius} onChange={(e) => setF({ ...f, radius: +e.target.value })} className="mt-3 w-full accent-accent-500" /></div>
          </div>
          <div><span className="mb-2 block text-[14px] font-medium">Postes visés <span className="muted font-normal">(1 à 3)</span></span>
            <PostePicker value={f.jobs} onChange={(jobs) => { setF({ ...f, jobs }); setMsg(""); }} /></div>
          <div><span className="mb-2 block text-[14px] font-medium">Secteurs <span className="muted font-normal">(facultatif)</span></span>
            <div className="flex flex-wrap gap-2">{SECTEURS.map((s) => (<label key={s}><input className="peer sr-only" type="checkbox" checked={f.secteurs.includes(s)} onChange={() => setF({ ...f, secteurs: f.secteurs.includes(s) ? f.secteurs.filter((x) => x !== s) : [...f.secteurs, s] })} /><span className={cn(chip)}>{s}</span></label>))}</div></div>
          <p className="text-[14px] font-medium" role="alert">{msg}</p>
          <div className="flex items-center gap-4"><Button type="submit">Enregistrer</Button><button type="button" className="linkbtn" onClick={() => onOpenChange(false)}>Annuler</button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
