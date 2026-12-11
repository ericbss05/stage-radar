import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { Brand } from "@/components/shared/Brand";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  // Première visite après l'inscription : crée la ligne `users` si le webhook n'est pas encore passé.
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");

  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-[720px] items-center justify-between gap-6 px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]">
          <Brand />
        </Link>
        {/* Barre de progression : placeholder statique, branchée en phase 3. */}
        <div className="h-1.5 w-40 rounded-full bg-panel" aria-hidden="true" />
      </header>
      <main id="main" className="mx-auto max-w-[720px] px-5 py-10">{children}</main>
    </div>
  );
}
