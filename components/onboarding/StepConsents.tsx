"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveConsentsAction } from "@/app/(onboarding)/onboarding/actions";
import { LEGAL_VERSION } from "@/lib/constants/legal";
import { consentsSchema, fieldErrors } from "@/lib/onboarding/schemas";
import { LegalDialog, type LegalDoc } from "./LegalDialog";
import { FieldError, StepActions, StepHeading, StepLayout, SwitchRow } from "./ui";

export function StepConsents({ initial }: { initial: { cgu: boolean; profil: boolean; newsletterBeta: boolean } }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [doc, setDoc] = useState<LegalDoc | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const local = consentsSchema.safeParse(v); // confort : le serveur revalide tout
    if (!local.success) return setErrors(fieldErrors(local.error));
    setErrors({});
    start(async () => {
      const res = await saveConsentsAction(v);
      if (res.ok) router.push("/onboarding?etape=2");
      else setErrors(res.errors);
    });
  };
  const set = (k: keyof typeof v) => (val: boolean) => { setV((s) => ({ ...s, [k]: val })); setErrors((s) => ({ ...s, [k]: "" })); };

  return (
    <StepLayout>
      <form onSubmit={submit} noValidate aria-labelledby="h-step" className="space-y-7">
        <StepHeading level={1} lead="Voici ce que Stage Radar garde, ce qu’il ne garde pas, et ce que tu acceptes en continuant.">Avant de commencer.</StepHeading>
        <ul className="space-y-2.5">
          <li><b className="block text-[0.9375rem] font-medium">Gardé</b><span className="text-sm text-ink-soft">Ton profil de recherche : type, durée, zone, secteurs et postes visés. Si tu ajoutes un CV : seulement les informations extraites, sans ton identité. Tu peux les corriger ou les supprimer.</span></li>
          <li><b className="block text-[0.9375rem] font-medium">Non gardé</b><span className="text-sm text-ink-soft">Ta position exacte : seules la ville et son centre approximatif sont retenus. Le fichier de ton CV n’est pas conservé. Rien n’est vendu.</span></li>
        </ul>
        <div className="space-y-1">
          <SwitchRow id="cgu" checked={v.cgu} onChange={set("cgu")} error={errors.cgu} tag={v.cgu ? "Accepté" : "Requis"}
            title="J’accepte les conditions d’utilisation et la politique de confidentialité."
            desc={<>À lire : <button type="button" className="underline underline-offset-2" onClick={() => setDoc("cgu")}>conditions d’utilisation</button> · <button type="button" className="underline underline-offset-2" onClick={() => setDoc("privacy")}>politique de confidentialité</button>.</>} />
          <SwitchRow id="profil" checked={v.profil} onChange={set("profil")} error={errors.profil} tag={v.profil ? "Accepté" : "Requis"}
            title="J’accepte que mon profil serve à classer les entreprises." desc="Nécessaire au fonctionnement. Retirable à tout moment." />
          <SwitchRow id="beta" checked={v.newsletterBeta} onChange={set("newsletterBeta")} tag={v.newsletterBeta ? "Activé" : "Facultatif"}
            title="Je veux être prévenu·e des nouveautés de la bêta." desc="Tu peux te désinscrire à tout moment." />
        </div>
        <FieldError>{errors.form}</FieldError>
        <p className="text-xs text-ink-soft">Textes juridiques : version {LEGAL_VERSION}, brouillon à faire relire avant mise en ligne.</p>
        <StepActions step={1} pending={pending} label="Accepter et continuer" />
      </form>
      <LegalDialog doc={doc} onClose={() => setDoc(null)} onAccept={() => { set("cgu")(true); setDoc(null); }} />
    </StepLayout>
  );
}
