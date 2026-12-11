"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { Spinner } from "@/components/shared/Loading";
import { TOTAL_STEPS } from "@/lib/onboarding/steps";

/** Colonne du formulaire + fenêtre d'aperçu à droite (masquée à l'étape 1, qui est seule). */
export function StepLayout({ children, aside, winTitle }: { children: ReactNode; aside?: ReactNode; winTitle?: string }) {
  return (
    <div className={`grid gap-12 ${aside ? "lg:grid-cols-[minmax(0,560px)_minmax(0,578px)] lg:justify-between" : "lg:grid-cols-[minmax(0,560px)] lg:justify-center"}`}>
      <div className="lg:pt-6">{children}</div>
      {aside && (
        <aside aria-label="Aperçu" className="lg:sticky lg:top-8 lg:self-start">
          <div className="win min-h-[460px] lg:min-h-[690px]">
            <div className="flex items-center gap-2 px-5 pt-4" aria-hidden="true">
              <i className="size-2.5 rounded-full bg-white/15" /><i className="size-2.5 rounded-full bg-white/15" /><i className="size-2.5 rounded-full bg-white/15" />
              <span className="ml-3 text-xs font-medium tracking-[.02em] text-white/55">{winTitle}</span>
            </div>
            <div className="animate-rise p-6 sm:p-8">{aside}</div>
          </div>
        </aside>
      )}
    </div>
  );
}

/** Titre de l'étape : reçoit le focus à l'arrivée, pour que le lecteur d'écran annonce le changement d'étape. */
export function StepHeading({ id = "h-step", children, lead, level = 2 }: { id?: string; children: ReactNode; lead: ReactNode; level?: 1 | 2 }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const Tag = level === 1 ? "h1" : "h2";
  return (
    <div>
      <Tag id={id} ref={ref} tabIndex={-1} className="h2 outline-none">{children}</Tag>
      <p className="mt-3 text-[1.0625rem] leading-[1.5] text-ink-soft">{lead}</p>
    </div>
  );
}

export function FieldError({ id, children }: { id?: string; children?: string }) {
  if (!children) return null;
  return <p id={id} role="alert" className="mt-2 text-sm font-medium text-orange-700">{children}</p>;
}

/** Interrupteur natif (case à cocher stylée) : accessible au clavier et aux lecteurs d'écran sans bibliothèque. */
export function SwitchRow({ id, checked, onChange, title, desc, tag, error }: { id: string; checked: boolean; onChange: (v: boolean) => void; title: ReactNode; desc: ReactNode; tag: string; error?: string }) {
  return (
    <div>
      <div className={`flex items-start gap-3 rounded-2xl p-3 hover:bg-ink/[.03] ${error ? "ring-2 ring-orange-700" : ""}`}>
        <span className="switch-light mt-0.5">
          <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-invalid={error ? true : undefined} aria-describedby={`${id}-desc${error ? ` ${id}-err` : ""}`} />
        </span>
        <label htmlFor={id} className="flex flex-1 cursor-pointer flex-col">
          <b className="text-[0.9375rem] font-medium">{title}</b>
        </label>
        <span className="shrink-0 pt-0.5 text-xs font-medium text-ink-soft">{tag}</span>
      </div>
      <p id={`${id}-desc`} className="-mt-1 pr-3 pb-2 pl-[3.75rem] text-sm text-ink-soft">{desc}</p>
      <FieldError id={`${id}-err`}>{error}</FieldError>
    </div>
  );
}

/** Pastille de choix (case ou radio native cachée + étiquette stylée). */
export const chipClass =
  "inline-flex h-10 cursor-pointer items-center rounded-full bg-panel px-4 text-sm font-medium peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink";

export function StepActions({ step, pending, label, onBack }: { step: number; pending: boolean; label: string; onBack?: () => void }) {
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3">
      {step > 1 && (
        <Link href={`/onboarding?etape=${step - 1}`} className="btn btn-soft" onClick={onBack}>Retour</Link>
      )}
      <button type="submit" className="btn btn-ink" disabled={pending} aria-busy={pending}>
        {pending && <Spinner />}
        {label}
      </button>
    </div>
  );
}

/** En-tête : progression visuelle + compteur annoncé (aria-live). */
export function ProgressHeader({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-4 sm:gap-6">
      <ol className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: TOTAL_STEPS }, (_, i) => (
          <li key={i} className={`h-[3px] w-6 rounded-full sm:w-10 ${i < step ? "bg-orange-500" : "bg-ink/15"}`} />
        ))}
      </ol>
      <span className="text-sm whitespace-nowrap text-ink-soft tabular-nums" aria-live="polite">Étape {step} sur {TOTAL_STEPS}</span>
    </div>
  );
}
