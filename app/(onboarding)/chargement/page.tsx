import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingChrome } from "@/components/onboarding/OnboardingChrome";
import { LoadingFlow } from "@/components/onboarding/LoadingFlow";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Préparation de ton profil" };

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  // Pas d'accès à cette page sans avoir validé l'onboarding.
  if (!user.onboardingCompletedAt) redirect("/onboarding");
  return (
    <OnboardingChrome>
      <LoadingFlow />
    </OnboardingChrome>
  );
}
