import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Zone protégée par le middleware Clerk (/onboarding, /chargement). Le fond et l'en-tête sont dans
// OnboardingChrome, car la barre de progression dépend de l'étape (?etape=) que seule la page connaît.
export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  // Première visite après l'inscription : crée la ligne `users` si le webhook n'est pas encore passé.
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  return children;
}
