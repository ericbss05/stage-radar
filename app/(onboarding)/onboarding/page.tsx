import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCvView } from "@/db/queries/cv";
import { getOnboardingState } from "@/db/queries/onboarding";
import { OnboardingChrome } from "@/components/onboarding/OnboardingChrome";
import { StepConsents } from "@/components/onboarding/StepConsents";
import { StepCv } from "@/components/onboarding/StepCv";
import { StepRecap, type RecapRow } from "@/components/onboarding/StepRecap";
import { StepSearch } from "@/components/onboarding/StepSearch";
import { StepZone } from "@/components/onboarding/StepZone";
import { ProgressHeader } from "@/components/onboarding/ui";
import { getCurrentUser } from "@/lib/auth/current-user";
import { dureeLabel, KIND_LABEL, posteLabel } from "@/lib/onboarding/catalog";
import { resolveStep } from "@/lib/onboarding/steps";

export const metadata: Metadata = { title: "Onboarding" };

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

// L'étape vient de l'URL (?etape=), la vérité vient de la base : on ne peut pas ouvrir une étape
// dont les précédentes obligatoires ne sont pas enregistrées, et un rechargement reprend là où on en était.
export default async function Page({ searchParams }: { searchParams: Promise<{ etape?: string | string[] }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  if (user.onboardingCompletedAt) redirect("/radar");

  const { latest, profile, progress } = await getOnboardingState(user.id);
  const { step, redirect: mustRedirect } = resolveStep((await searchParams).etape, progress);
  if (mustRedirect) redirect(`/onboarding?etape=${step}`);

  const cv = step >= 4 ? await getCvView(user.id) : null;
  const cvItems = cv ? cv.skills.length + cv.languages.length + cv.education.length + cv.experiences.length : 0;

  const recap: RecapRow[] = profile
    ? [
        { label: "Recherche", value: `${KIND_LABEL[profile.kind]} · ${dureeLabel(profile.durationMonths)}`, step: 2 },
        { label: "Début", value: profile.startDate ? longDate(profile.startDate) : "—", step: 2 },
        { label: "Poste visé", value: profile.jobs.map((j) => posteLabel(j.jobRef)).join(", ") || "—", step: 2 },
        { label: profile.locations.length > 1 ? "Zones" : "Zone", value: profile.locations.map((l) => `${l.city} (${l.postcode}) · ${l.radiusKm} km`).join(" ; ") || "—", step: 3 },
        { label: "Secteurs", value: profile.sectors.join(", ") || "Tous les secteurs", step: 3 },
        { label: "CV", value: cvItems ? `${cvItems} éléments retenus, identité retirée` : "Pas de CV", step: 4 },
      ]
    : [];

  return (
    <OnboardingChrome progress={<ProgressHeader step={step} />}>
      {/* key = étape : le formulaire repart d'un état propre, rempli depuis la base */}
      {step === 1 && <StepConsents key={1} initial={{ cgu: !!latest.cgu, profil: !!latest.profil, newsletterBeta: !!latest.newsletter_beta }} />}
      {step === 2 && (
        <StepSearch key={2} initial={{
          kind: profile?.kind ?? "stage",
          durationMonths: profile?.durationMonths ?? 6,
          startDate: profile?.startDate ?? "",
          jobs: profile?.jobs.map((j) => j.jobRef) ?? [],
        }} />
      )}
      {step === 3 && <StepZone key={3} initial={{
          locations: profile?.locations.length
            ? profile.locations.map((l) => ({ place: l.city, citycode: l.citycode ?? undefined, radiusKm: l.radiusKm }))
            : [{ place: "", radiusKm: 30 }],
          sectors: profile?.sectors ?? [],
        }} />}
      {step === 4 && cv && <StepCv key={4} initialView={cv} initialConsent={!!latest.cv_analysis} />}
      {step === 5 && <StepRecap key={5} rows={recap} />}
    </OnboardingChrome>
  );
}
