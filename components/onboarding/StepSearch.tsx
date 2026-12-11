"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSearchAction } from "@/app/(onboarding)/onboarding/actions";
import { DUREES, MAX_POSTES } from "@/lib/onboarding/catalog";
import { fieldErrors, searchSchema, todayIso } from "@/lib/onboarding/schemas";
import { PostePicker } from "./PostePicker";
import { chipClass, FieldError, StepActions, StepHeading, StepLayout } from "./ui";

export type SearchInitial = { kind: "stage" | "alternance"; durationMonths: number; startDate: string; jobs: string[] };

const ITEMS: [string, string, string][] = [
  ["◎", "Il repère les entreprises", "Il filtre par zone, taille et secteur, y compris celles sans offre publiée."],
  ["↗", "Il les classe par probabilité", "Chaque entreprise se place sur une échelle continue : plus elle est à droite, plus elle a de chances de recruter dans ta fenêtre."],
  ["i", "Il explique chaque classement", "Tu vois les raisons derrière chaque position, pour décider en connaissance de cause."],
  ["☺", "Il te donne un interlocuteur", "Tu sais à quel poste écrire, et Stage Radar envoie ta candidature une fois que tu l’as validée."],
];

export function StepSearch({ initial }: { initial: SearchInitial }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const clear = (k: string) => setErrors((e) => ({ ...e, [k]: "" }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const local = searchSchema.safeParse(v);
    if (!local.success) return setErrors(fieldErrors(local.error));
    setErrors({});
    start(async () => {
      const res = await saveSearchAction(v);
      if (res.ok) router.push("/onboarding?etape=3");
      else setErrors(res.errors);
    });
  };

  return (
    <StepLayout
      winTitle="Ta recherche"
      aside={
        <>
          <h3 className="text-[1.375rem] font-semibold tracking-[-0.022em]">Ce que Stage Radar fait de tes réponses</h3>
          <ul className="mt-8 space-y-7">
            {ITEMS.map(([i, t, d]) => (
              <li key={t} className="flex gap-4">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-[0.8125rem] font-medium">{i}</span>
                <span><b className="block text-[0.9375rem] font-medium">{t}</b><span className="text-sm text-white/65">{d}</span></span>
              </li>
            ))}
          </ul>
        </>
      }
    >
      <form onSubmit={submit} noValidate aria-labelledby="h-step" className="space-y-7">
        <StepHeading lead="Toutes les réponses sont nécessaires pour classer les entreprises. Tu pourras tout modifier ensuite.">Que cherches-tu ?</StepHeading>

        <fieldset>
          <legend className="mb-2 text-sm text-ink-soft">Type de recherche</legend>
          <div className="inline-flex rounded-full bg-panel p-1 shadow-[inset_0_1px_3px_rgb(11_11_12/.12)]">
            {(["stage", "alternance"] as const).map((k) => (
              <label key={k}>
                <input className="peer sr-only" type="radio" name="kind" checked={v.kind === k} onChange={() => setV({ ...v, kind: k })} />
                <span className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-sm font-medium peer-checked:bg-white peer-checked:shadow-[0_0_0_1px_rgb(11_11_12/.06),0_2px_6px_-2px_rgb(11_11_12/.2)] peer-focus-visible:outline-2 peer-focus-visible:outline-ink">{k === "stage" ? "Stage" : "Alternance"}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm text-ink-soft">Durée</legend>
          <div className="flex flex-wrap gap-2">
            {DUREES.map((d) => (
              <label key={d.months}>
                <input className="peer sr-only" type="radio" name="duree" checked={v.durationMonths === d.months} onChange={() => setV({ ...v, durationMonths: d.months })} />
                <span className={chipClass}>{d.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="debut" className="text-sm text-ink-soft">Début visé</label>
          <input id="debut" type="date" className="input mt-2" min={todayIso()} value={v.startDate} aria-invalid={!!errors.startDate || undefined} aria-describedby="debut-help debut-err"
            onChange={(e) => { setV({ ...v, startDate: e.target.value }); clear("startDate"); }} />
          <p id="debut-help" className="mt-2 text-[0.8125rem] text-ink-soft">Une date approximative suffit.</p>
          <FieldError id="debut-err">{errors.startDate}</FieldError>
        </div>

        <div className="relative z-20">
          <span className="mb-2 block text-sm text-ink-soft">Poste visé <span>(1 à {MAX_POSTES})</span></span>
          <PostePicker value={v.jobs} onChange={(jobs) => { setV({ ...v, jobs }); clear("jobs"); }} invalid={!!errors.jobs} describedBy="poste-err" />
          <FieldError id="poste-err">{errors.jobs}</FieldError>
        </div>

        <FieldError>{errors.form}</FieldError>
        <StepActions step={2} pending={pending} label="Continuer" />
      </form>
    </StepLayout>
  );
}
