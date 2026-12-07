import Link from "next/link";
import type { ReactNode } from "react";

/** Affiche une valeur ; si elle est encore un « [à compléter] », elle est surlignée. */
export function V({ children }: { children: string }) {
  return children.startsWith("[") ? (
    <mark className="rounded bg-amber-100 px-1 text-amber-900">{children}</mark>
  ) : (
    <>{children}</>
  );
}

export function Mail({ email }: { email: string }) {
  return (
    <a href={email.startsWith("[") ? undefined : `mailto:${email}`}>
      <V>{email}</V>
    </a>
  );
}

export default function LegalShell({
  title,
  updatedAt,
  other,
  children,
}: {
  title: string;
  updatedAt: string;
  other: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <>
      <header className="border-b border-slate-200">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Link href="/" className="text-base font-semibold tracking-tight text-slate-900">Stage Radar</Link>
          <Link href="/" className="text-sm text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline">← Retour à l’accueil</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-12 md:py-16">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-slate-500">Dernière mise à jour : <V>{updatedAt}</V></p>
        <div className="mt-10 space-y-10 text-[0.9375rem] leading-relaxed text-slate-700 [&_a]:text-slate-900 [&_a]:underline [&_a]:underline-offset-4 [&_dd]:mb-3 [&_dt]:font-medium [&_dt]:text-slate-900 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_p+p]:mt-3 [&_ul+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-sm text-slate-500">
          <span>© Stage Radar</span>
          <Link href={other.href} className="underline-offset-4 hover:text-slate-900 hover:underline">{other.label}</Link>
        </div>
      </footer>
    </>
  );
}
