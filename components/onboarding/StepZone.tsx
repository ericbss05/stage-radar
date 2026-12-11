"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveZoneAction, suggestPlacesAction } from "@/app/(onboarding)/onboarding/actions";
import type { Place } from "@/lib/geo/types";
import { RADIUS_MAX, RADIUS_MIN, RADIUS_STEP, SECTEURS } from "@/lib/onboarding/catalog";
import { fieldErrors, zoneSchema } from "@/lib/onboarding/schemas";
import { chipClass, FieldError, StepActions, StepHeading, StepLayout } from "./ui";

export type ZoneInitial = { place: string; citycode?: string; radiusKm: number; sectors: string[] };

export function StepZone({ initial }: { initial: ZoneInitial }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [place, setPlace] = useState(initial.place);
  const [citycode, setCitycode] = useState<string | undefined>(initial.citycode);
  const [radius, setRadius] = useState(initial.radiusKm);
  const [sectors, setSectors] = useState(initial.sectors);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const seq = useRef(0); // ignore les réponses arrivées dans le désordre

  // Suggestions pendant la frappe, avec 350 ms de pause pour ne pas solliciter le service à chaque lettre.
  useEffect(() => {
    const q = place.trim();
    if (q.length < 3 || citycode) { seq.current++; return void setSuggestions([]); }
    const mine = ++seq.current;
    const t = setTimeout(async () => {
      const res = await suggestPlacesAction(q);
      if (mine !== seq.current) return;
      if (res.ok) setSuggestions(res.data);
      else setSuggestions([]);
    }, 350);
    return () => clearTimeout(t);
  }, [place, citycode]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { place, citycode, radiusKm: radius, sectors };
    const local = zoneSchema.safeParse(payload);
    if (!local.success) return setErrors(fieldErrors(local.error));
    setErrors({});
    start(async () => {
      const res = await saveZoneAction(payload);
      if (res.ok) router.push("/onboarding?etape=4");
      else setErrors(res.errors); // ville introuvable ou service indisponible : l'étudiant peut corriger et réessayer
    });
  };

  const ringR = 30 + ((radius - RADIUS_MIN) / (RADIUS_MAX - RADIUS_MIN)) * 150;
  const name = place.trim() || "ta ville";

  return (
    <StepLayout
      winTitle="Ta zone"
      aside={
        <>
          <p className="text-[0.8125rem] font-medium text-white/55">Ta zone · schéma illustratif</p>
          <p className="mt-1 text-[0.9375rem]" aria-live="polite">Rayon de {radius} km autour de {name}.</p>
          <svg viewBox="0 0 400 400" role="img" aria-label="Schéma : cercles autour de ta ville représentant le rayon de recherche" className="mx-auto mt-4 w-full max-w-[400px]">
            <g fill="none" stroke="currentColor" strokeOpacity=".14" strokeDasharray="3 5"><circle cx="200" cy="200" r="60" /><circle cx="200" cy="200" r="120" /><circle cx="200" cy="200" r="180" /></g>
            <defs><linearGradient id="sweepg" gradientUnits="userSpaceOnUse" x1="200" y1="40" x2="295" y2="75"><stop offset="0" stopColor="currentColor" stopOpacity="0" /><stop offset="1" stopColor="currentColor" stopOpacity=".26" /></linearGradient></defs>
            <g className="animate-sweep" style={{ transformOrigin: "200px 200px" }}><path d="M200 200 L200 20 A180 180 0 0 1 315.7 62.1 Z" fill="url(#sweepg)" /><line x1="200" y1="200" x2="315.7" y2="62.1" stroke="currentColor" strokeOpacity=".5" /></g>
            <circle cx="200" cy="200" r={ringR} fill="currentColor" fillOpacity=".05" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.5" style={{ transition: "r .45s cubic-bezier(.2,.7,.2,1)" }} />
            <g className="fill-orange-500"><circle cx="228" cy="160" r="3.5" /><circle cx="150" cy="226" r="3.5" /><circle cx="262" cy="236" r="3.5" /></g>
            <g fill="currentColor" fillOpacity=".45"><circle cx="120" cy="150" r="3" /><circle cx="300" cy="120" r="3" /><circle cx="90" cy="290" r="3" /><circle cx="320" cy="290" r="3" /><circle cx="200" cy="40" r="3" /></g>
            <circle className="animate-pulse2" cx="200" cy="200" r="5" fill="currentColor" />
            <text x="214" y="206" fontSize="13" fill="currentColor">{place.trim() || "Ta ville"}</text>
          </svg>
          <div className="mx-auto mt-4 max-w-[320px]"><div className="h-1.5 rounded-full bg-gradient-to-r from-white/15 to-orange-500" /><div className="mt-1.5 flex justify-between text-xs text-white/55"><span>Moins probable</span><span>Plus probable</span></div></div>
          <p className="mt-4 text-center text-[0.8125rem] text-white/55">Chaque point est une entreprise d’exemple. Ce schéma n’est pas une carte.</p>
        </>
      }
    >
      <form onSubmit={submit} noValidate aria-labelledby="h-step" className="space-y-7">
        <StepHeading lead="Stage Radar cherche dans le rayon que tu choisis autour de ta ville.">Où veux-tu travailler ?</StepHeading>

        <div>
          <label htmlFor="ville" className="text-sm text-ink-soft">Ville ou code postal</label>
          <input id="ville" className="input mt-2" value={place} autoComplete="off" placeholder="Ex. : Dijon ou 21000" aria-invalid={!!errors.place || undefined} aria-describedby="ville-sug ville-err"
            onChange={(e) => { setPlace(e.target.value); setCitycode(undefined); setErrors((x) => ({ ...x, place: "" })); }} />
          <div id="ville-sug" aria-live="polite">
            {suggestions.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Suggestions de communes">
                {suggestions.map((s) => (
                  <li key={s.citycode}>
                    <button type="button" className={`${chipClass} h-auto min-h-10 py-1.5`} onClick={() => { setPlace(s.city); setCitycode(s.citycode); setSuggestions([]); }}>
                      {s.city} <span className="ml-1.5 font-normal text-ink-soft">{s.postcode}{s.context ? ` · ${s.context.split(",")[0]}` : ""}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="mt-2 text-[0.8125rem] text-ink-soft">Seule la commune est retenue, jamais ton adresse.</p>
          <FieldError id="ville-err">{errors.place}</FieldError>
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label htmlFor="rayon" className="text-sm text-ink-soft">Rayon de recherche</label>
            <output htmlFor="rayon" className="text-sm font-medium tabular-nums">{radius} km</output>
          </div>
          <input id="rayon" type="range" min={RADIUS_MIN} max={RADIUS_MAX} step={RADIUS_STEP} value={radius} onChange={(e) => setRadius(+e.target.value)} className="h-2 w-full cursor-pointer accent-orange-500" />
          <FieldError>{errors.radiusKm}</FieldError>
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
