import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/shared/Brand";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Zone protégée : la protection (Clerk) arrive en phase 2, la sidebar « inset » en phase 4.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[14rem_1fr]">
      <aside className="flex items-center gap-6 border-b border-ink/10 px-5 py-4 md:flex-col md:items-start md:border-r md:border-b-0">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]">
          <Brand />
        </Link>
        <nav aria-label="Navigation de l’application" className="flex gap-4 text-[0.9375rem] md:flex-col md:gap-2">
          <Link className="hover:underline" href="/radar">Radar</Link>
          <Link className="hover:underline" href="/profil">Profil</Link>
        </nav>
      </aside>
      <main id="main" className="px-5 py-8 md:px-10">{children}</main>
    </div>
  );
}
