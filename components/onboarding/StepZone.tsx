"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { saveZoneAction, suggestPlacesAction } from "@/app/(onboarding)/onboarding/actions";
import type { Place } from "@/lib/geo/types";
import { RADIUS_MAX, RADIUS_MIN, RADIUS_STEP, SECTEURS } from "@/lib/onboarding/catalog";
import { fieldErrors, MAX_LOCATIONS, zoneSchema } from "@/lib/onboarding/schemas";
import { chipClass, FieldError, StepActions, StepHeading, StepLayout } from "./ui";

export type LocationDraft = { place: string; citycode?: string; radiusKm: number };
export type ZoneInitial = { locations: LocationDraft[]; sectors: string[] };

/** Une ligne du formulaire : commune (avec suggestions) + son rayon. Gère ses propres suggestions. */
function LocationRow({ index, value, onChange, onRemove, onFocus, error, radiusError }: {
  index: number; value: LocationDraft; onChange: (v: LocationDraft) => void; onRemove?: () => void; onFocus: () => void; error?: string; radiusError?: string;
}) {
  const uid = useId();
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const seq = useRef(0); // ignore les réponses arrivées dans le désordre

  // Suggestions pendant la frappe, avec 350 ms de pause pour ne pas solliciter le service à chaque lettre.
  useEffect(() => {
    const q = value.place.trim();
    if (q.length < 3 || value.citycode) { seq.current++; return void setSuggestions([]); }
    const mine = ++seq.current;
    const t = setTimeout(async () => {
      const res = await suggestPlacesAction(q);
      if (mine === seq.current) setSuggestions(res.ok ? res.data : []);
    }, 350);
    return () => clearTimeout(t);
  }, [value.place, value.citycode]);

  const n = index + 1;
  return (
    <fieldset className="space-y-4 rounded-[var(--radius-lg)] bg-panel/60 p-4" onFocus={onFocus}>
      <legend className="sr-only">Localisation {n}</legend>
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <label htmlFor={`${uid}-ville`} className="text-sm text-ink-soft">Ville ou code postal{index > 0 ? ` (localisation ${n})` : ""}</label>
          <input id={`${uid}-ville`} className="input mt-2" value={value.place} autoComplete="off" placeholder="Ex. : Dijon ou 21000" aria-invalid={!!error || undefined} aria-describedby={`${uid}-sug ${uid}-err`}
            onChange={(e) => onChange({ ...value, place: e.target.value, citycode: undefined })} />
        </div>
        {onRemove && <button type="button" className="btn btn-soft btn-sm" onClick={onRemove} aria-label={`Retirer la localisation ${n}${value.place.trim() ? ` : ${value.place.trim()}` : ""}`}>Retirer</button>}
      </div>
      <div id={`${uid}-sug`} aria-live="polite">
        {suggestions.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Suggestions de communes">
            {suggestions.map((sg) => (
              <li key={sg.citycode}>
                <button type="button" className={`${chipClass} h-auto min-h-10 bg-paper py-1.5`} onClick={() => { onChange({ ...value, place: sg.city, citycode: sg.citycode }); setSuggestions([]); }}>
                  {sg.city} <span className="ml-1.5 font-normal text-ink-soft">{sg.postcode}{sg.context ? ` · ${sg.context.split(",")[0]}` : ""}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <FieldError id={`${uid}-err`}>{error}</FieldError>
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <label htmlFor={`${uid}-rayon`} className="text-sm text-ink-soft">Rayon de recherche</label>
          <output htmlFor={`${uid}-rayon`} className="text-sm font-medium tabular-nums">{value.radiusKm} km</output>
        </div>
        <input id={`${uid}-rayon`} type="range" min={RADIUS_MIN} max={RADIUS_MAX} step={RADIUS_STEP} value={value.radiusKm} onChange={(e) => onChange({ ...value, radiusKm: +e.target.value })} className="h-2 w-full cursor-pointer accent-orange-500" />
        <FieldError>{radiusError}</FieldError>
      </div>
    </fieldset>
  );
}

export function StepZone({ initial }: { initial: ZoneInitial }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [locs, setLocs] = useState(initial.locations);
  const [active, setActive] = useState(0); // ligne affichée dans le schéma
  const [sectors, setSectors] = useState(initial.sectors);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");

  const update = (i: number, v: LocationDraft) => {
    setLocs((l) => l.map((x, k) => (k === i ? v : x)));
    setErrors((e) => ({ ...e, [`locations.${i}.place`]: "", locations: "" }));
  };
  const add = () => { setLocs((l) => [...l, { place: "", radiusKm: 30 }]); setActive(locs.length); setNote("Localisation ajoutée."); };
  const remove = (i: number) => { setLocs((l) => l.filter((_, k) => k !== i)); setActive(0); setErrors({}); setNote("Localisation retirée."); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { locations: locs, sectors };
    const local = zoneSchema.safeParse(payload);
    if (!local.success) return setErrors(fieldErrors(local.error, true));
    setErrors({});
    start(async () => {
      const res = await saveZoneAction(payload);
      if (res.ok) router.push("/onboarding?etape=4");
      else setErrors(res.errors); // ville introuvable ou service indisponible : l'étudiant peut corriger et réessayer
    });
  };

  const cur = locs[Math.min(active, locs.length - 1)];
  const ringR = 30 + ((cur.radiusKm - RADIUS_MIN) / (RADIUS_MAX - RADIUS_MIN)) * 150;
  const label = cur.place.trim() || "Ta ville";

  return (
    <StepLayout
      winTitle={locs.length > 1 ? "Tes zones" : "Ta zone"}
      aside={
        <>
          <p className="text-[0.8125rem] font-medium text-white/55">{locs.length > 1 ? "Tes zones · schéma illustratif d’une zone à la fois" : "Ta zone · schéma illustratif"}</p>
          <ul className="mt-1 space-y-0.5 text-[0.9375rem]" aria-live="polite">
            {locs.map((l, i) => <li key={i}>Rayon de {l.radiusKm} km autour de {l.place.trim() || "ta ville"}.</li>)}
          </ul>
          <svg viewBox="0 0 400 400" role="img" aria-label="Schéma : cercles autour de ta ville représentant le rayon de recherche" className="mx-auto mt-4 w-full max-w-[400px]">
            <g fill="none" stroke="currentColor" strokeOpacity=".14" strokeDasharray="3 5"><circle cx="200" cy="200" r="60" /><circle cx="200" cy="200" r="120" /><circle cx="200" cy="200" r="180" /></g>
            <defs><linearGradient id="sweepg" gradientUnits="userSpaceOnUse" x1="200" y1="40" x2="295" y2="75"><stop offset="0" stopColor="currentColor" stopOpacity="0" /><stop offset="1" stopColor="currentColor" stopOpacity=".26" /></linearGradient></defs>
            <g className="animate-sweep" style={{ transformOrigin: "200px 200px" }}><path d="M200 200 L200 20 A180 180 0 0 1 315.7 62.1 Z" fill="url(#sweepg)" /><line x1="200" y1="200" x2="315.7" y2="62.1" stroke="currentColor" strokeOpacity=".5" /></g>
            <circle cx="200" cy="200" r={ringR} fill="currentColor" fillOpacity=".05" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.5" style={{ transition: "r .45s cubic-bezier(.2,.7,.2,1)" }} />
            <g className="fill-orange-500"><circle cx="228" cy="160" r="3.5" /><circle cx="150" cy="226" r="3.5" /><circle cx="262" cy="236" r="3.5" /></g>
            <g fill="currentColor" fillOpacity=".45"><circle cx="120" cy="150" r="3" /><circle cx="300" cy="120" r="3" /><circle cx="90" cy="290" r="3" /><circle cx="320" cy="290" r="3" /><circle cx="200" cy="40" r="3" /></g>
            <circle className="animate-pulse2" cx="200" cy="200" r="5" fill="currentColor" />
            <text x="214" y="206" fontSize="13" fill="currentColor">{label}</text>
          </svg>
          <div className="mx-auto mt-4 max-w-[320px]"><div className="h-1.5 rounded-full bg-gradient-to-r from-white/15 to-orange-500" /><div className="mt-1.5 flex justify-between text-xs text-white/55"><span>Moins probable</span><span>Plus probable</span></div></div>
          <p className="mt-4 text-center text-[0.8125rem] text-white/55">Chaque point est une entreprise d’exemple. Ce schéma n’est pas une carte.</p>
        </>
      }
    >
      <form onSubmit={submit} noValidate aria-labelledby="h-step" className="space-y-7">
        <StepHeading lead={`Stage Radar cherche dans le rayon que tu choisis autour de chaque ville. Tu peux en indiquer jusqu’à ${MAX_LOCATIONS}.`}>Où veux-tu travailler ?</StepHeading>

        <div className="space-y-4">
          {locs.map((l, i) => (
            <LocationRow key={i} index={i} value={l} onChange={(v) => update(i, v)} onFocus={() => setActive(i)}
              onRemove={locs.length > 1 ? () => remove(i) : undefined} error={errors[`locations.${i}.place`]} radiusError={errors[`locations.${i}.radiusKm`]} />
          ))}
          <FieldError>{errors.locations}</FieldError>
          {locs.length < MAX_LOCATIONS && <button type="button" className="btn btn-soft btn-sm" onClick={add}>+ Ajouter une localisation</button>}
          <p className="text-[0.8125rem] text-ink-soft">Seule la commune est retenue, jamais ton adresse. <span>{locs.length} sur {MAX_LOCATIONS}.</span></p>
          <p className="sr-only" role="status" aria-live="polite">{note}</p>
        </div>

        <div>
          <span className="mb-2 block text-sm text-ink-soft">Secteurs <span>(facultatif)</span></span>
          <div className="flex flex-wrap gap-2">
            {SECTEURS.map((s) => (
              <label key={s}>
                <input className="peer sr-only" type="checkbox" checked={sectors.includes(s)} onChange={() => setSectors(sectors.includes(s) ? sectors.filter((x) => x !== s) : [...sectors, s])} />
                <span className={chipClass}>{s}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-soft">Pas de préférence ? Ne choisis rien : tous les secteurs sont pris en compte.</p>
          <FieldError>{errors.sectors}</FieldError>
        </div>

        <FieldError>{errors.form}</FieldError>
        <StepActions step={3} pending={pending} label="Continuer" />
      </form>
    </StepLayout>
  );
}
