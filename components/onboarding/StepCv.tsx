"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { uploadCvAction } from "@/app/(onboarding)/onboarding/actions";
import { Spinner } from "@/components/shared/Loading";
import type { CvView } from "@/db/queries/cv";
import { CV_ACCEPT, CV_MAX_BYTES } from "@/lib/cv/file";
import { CvFeatures } from "./CvFeatures";
import { FieldError, StepHeading, StepLayout, SwitchRow } from "./ui";

const STEPS: [string, string][] = [
  ["Lecture du texte", "Le texte du PDF ou du DOCX est extrait sur nos serveurs, sans IA. Un scan sans texte est refusé."],
  ["Retrait de l’identité", "Nom, téléphone, e-mail, adresse et liens de profil sont retirés avant toute analyse. Les noms d’employeurs ne sont pas retenus."],
  ["Caractéristiques", "Tu vérifies et corriges ce qui a été retenu. Le fichier d’origine n’est pas conservé : seules ces informations le sont."],
];

export function StepCv({ initialView, initialConsent }: { initialView: CvView; initialConsent: boolean }) {
  const router = useRouter();
  const [view, setView] = useState(initialView);
  const [consent, setConsent] = useState(initialConsent);
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const analyzed = view.status === "analyzed";

  const analyze = () => {
    // Confort : mêmes règles que le serveur, qui les rejoue toutes.
    if (!file) return;
    const okType = /\.(pdf|docx)$/i.test(file.name);
    if (!okType) return setErrors({ cv: "Seuls les fichiers PDF et DOCX sont acceptés." });
    if (file.size > CV_MAX_BYTES) return setErrors({ cv: "Ton CV doit faire 10 Mo maximum." });
    if (!consent) return setErrors({ cvc: "Pour analyser ton CV, accepte son traitement, ou retire le fichier." });
    setErrors({});
    const fd = new FormData();
    fd.set("cv", file);
    fd.set("consent", "true");
    start(async () => {
      const res = await uploadCvAction(fd);
      if (res.ok) {
        setView(res.data);
        setFile(null);
        if (fileInput.current) fileInput.current.value = "";
        setNote("Analyse terminée. Vérifie ce qui a été retenu.");
      } else setErrors(res.errors);
    });
  };

  return (
    <StepLayout
      winTitle="Ton CV"
      aside={
        <>
          <h3 className="text-[1.375rem] font-semibold tracking-[-0.022em]">Ce qui arrive à ton CV</h3>
          <ol className="mt-8 space-y-7">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-[0.8125rem] font-medium">{i + 1}</span>
                <span><b className="block text-[0.9375rem] font-medium">{t}</b><span className="text-sm text-white/65">{d}</span></span>
              </li>
            ))}
          </ol>
        </>
      }
    >
      <div className="space-y-7">
        <StepHeading lead="Avec ton CV, Stage Radar classe les entreprises selon ton parcours. Sans lui, le classement se fait sur ton poste et ta zone.">Ton CV, recommandé.</StepHeading>

        {!analyzed && (
          <>
            <div>
              <label htmlFor="cv" className="text-sm text-ink-soft">Fichier PDF ou DOCX (10 Mo maximum)</label>
              <input ref={fileInput} id="cv" type="file" accept={CV_ACCEPT} aria-invalid={!!errors.cv || undefined} aria-describedby="cv-name cv-err"
                onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErrors({}); }}
                className="mt-2 block h-auto w-full rounded-xl bg-panel px-3.5 py-2.5 text-[0.9375rem] shadow-[inset_0_1px_3px_rgb(11_11_12/.12)] file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:text-white" />
              <p id="cv-name" className="mt-2 text-[0.8125rem] text-ink-soft" aria-live="polite">{file ? `${file.name} · ${Math.round(file.size / 1024)} Ko` : "Aucun fichier choisi."}</p>
              <FieldError id="cv-err">{errors.cv}</FieldError>
            </div>
            <SwitchRow id="cv-consent" checked={consent} onChange={(v) => { setConsent(v); setErrors((e) => ({ ...e, cvc: "" })); }} error={errors.cvc} tag={file ? (consent ? "Accepté" : "Requis") : "Facultatif"}
              title="J’accepte que mon CV soit analysé automatiquement."
              desc="Stage Radar retire ton nom, ton e-mail, ton téléphone et ton adresse avant l’analyse, qui se fait sur nos serveurs. Ton fichier n’est pas conservé. Tu peux supprimer ce qui en a été extrait à tout moment." />
          </>
        )}

        {analyzed && <CvFeatures view={view} onChange={setView} onAnnounce={setNote} />}
        <p className="sr-only" role="status" aria-live="polite">{note}</p>
        <FieldError>{errors.form}</FieldError>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/onboarding?etape=3" className="btn btn-soft">Retour</Link>
          {!analyzed && file ? (
            <>
              <button type="button" className="btn btn-ink" disabled={pending} aria-busy={pending} onClick={analyze}>{pending && <Spinner />}{pending ? "Analyse en cours…" : "Analyser mon CV"}</button>
              <button type="button" className="btn btn-soft" onClick={() => router.push("/onboarding?etape=5")}>Passer cette étape</button>
            </>
          ) : (
            <button type="button" className="btn btn-ink" onClick={() => router.push("/onboarding?etape=5")}>{analyzed ? "Continuer" : "Passer cette étape"}</button>
          )}
        </div>
      </div>
    </StepLayout>
  );
}
