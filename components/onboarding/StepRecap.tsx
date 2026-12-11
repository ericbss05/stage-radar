"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { finishOnboardingAction } from "@/app/(onboarding)/onboarding/actions";
import { StepActions, StepHeading, StepLayout, FieldError } from "./ui";

export type RecapRow = { label: string; value: string; step: number };

export function StepRecap({ rows }: { rows: RecapRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    start(async () => {
      const res = await finishOnboardingAction(); // une seule transaction côté serveur
      if (res.ok) router.push("/chargement");
      else setError(res.errors.form ?? "Une erreur est survenue. Réessaie.");
    });
  };

  return (
    <StepLayout
      winTitle="Ton profil"
      aside={
        <>
          <h3 className="text-[1.375rem] font-semibold tracking-[-0.022em]">Ton profil</h3>
          <dl className="mt-6 divide-y divide-white/10">
            {rows.map((r) => (
              <div key={r.label} className="flex items-start gap-4 py-4 text-[0.9375rem]">
                <dt className="w-28 shrink-0 text-white/65 sm:w-32">{r.label}</dt>
                <dd className="min-w-0 flex-1 font-medium break-words">{r.value}</dd>
                <Link href={`/onboarding?etape=${r.step}`} aria-label={`Modifier : ${r.label}`} className="text-white/65 hover:text-white">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="m13.5 6.5 4 4" /></svg>
                </Link>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-[0.8125rem] text-white/55">Tu pourras modifier ou supprimer ton profil à tout moment depuis tes réglages.</p>
        </>
      }
    >
      <form onSubmit={submit} aria-labelledby="h-step" className="space-y-7">
        <StepHeading lead="Vérifie ton profil à droite. Tu peux modifier chaque ligne avec le crayon.">Tout est prêt ?</StepHeading>
        <p className="text-[0.9375rem] text-ink-soft">Une fois validé, Stage Radar prépare ton profil pour le classement. Tu pourras tout changer, exporter ou supprimer depuis les réglages.</p>
        <FieldError>{error}</FieldError>
        <StepActions step={5} pending={pending} label="Valider" />
      </form>
    </StepLayout>
  );
}
