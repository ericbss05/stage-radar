/** Petit indicateur pour un bouton qui attend. Décoratif : le texte du bouton dit ce qui se passe. */
export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none ${className}`} />;
}

export type LoadingStepState = "done" | "active" | "todo";

/**
 * Chargement d'une page entière : anneau « radar » + libellé + étapes réelles (facultatives).
 * Pas de pourcentage : on n'affiche que ce qui est vraiment en cours ou terminé.
 */
export function Loading({ label, steps, className = "" }: { label: string; steps?: { text: string; state: LoadingStepState }[]; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center gap-6 text-center ${className}`}>
      <div className="relative size-24" aria-hidden="true">
        <span className="absolute inset-0 rounded-full border border-current opacity-15" />
        <span className="absolute inset-3 rounded-full border border-current opacity-25" />
        <span className="absolute inset-0 animate-sweep">
          <span className="absolute top-0 left-1/2 h-1/2 w-px origin-bottom bg-gradient-to-b from-orange-500 to-transparent" />
        </span>
        <span className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500" />
      </div>
      <p className="text-base font-medium">{label}</p>
      {steps && (
        <ol className="space-y-2 text-left text-sm">
          {steps.map((s) => (
            <li key={s.text} className={`flex items-center gap-3 ${s.state === "todo" ? "text-ink-soft" : ""}`}>
              <span className="w-4 text-center" aria-hidden="true">{s.state === "done" ? "✓" : s.state === "active" ? <Spinner className="size-3" /> : "·"}</span>
              <span>{s.text}<span className="sr-only">{s.state === "done" ? " : terminé" : s.state === "active" ? " : en cours" : " : à venir"}</span></span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Page de chargement plein écran (transition onboarding → radar). */
export function LoadingPage({ children }: { children: React.ReactNode }) {
  return <div className="grid min-h-dvh place-items-center px-6">{children}</div>;
}
