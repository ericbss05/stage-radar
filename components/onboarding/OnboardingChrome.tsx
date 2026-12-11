import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/shared/Brand";

/** Fond et en-tête communs à l'onboarding et à la page de chargement. */
export function OnboardingChrome({ progress, children }: { progress?: ReactNode; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 size-[520px] rounded-full bg-orange-500/10 blur-3xl" />
        <div className="absolute right-0 -bottom-40 size-[560px] rounded-full bg-ink/5 blur-3xl" />
      </div>
      <header className="relative z-10 mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 py-6 sm:px-8 lg:px-20 lg:py-7">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]"><Brand /></Link>
        {progress}
      </header>
      <main id="main" className="relative z-10 mx-auto max-w-[1440px] px-5 pb-16 sm:px-8 lg:px-20">{children}</main>
    </div>
  );
}
