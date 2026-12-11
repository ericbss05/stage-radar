import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/** Composant de chargement réutilisable : anneau radar animé + libellé (+ étapes facultatives). */
export function Loading({ label = "Chargement…", steps, step = 0, className }: { label?: string; steps?: string[]; step?: number; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center justify-center gap-6 text-center", className)}>
      <div className="relative size-24" aria-hidden="true">
        <span className="absolute inset-0 rounded-full border border-current opacity-15" />
        <span className="absolute inset-3 rounded-full border border-current opacity-25" />
        <span className="absolute inset-0 animate-sweep">
          <span className="absolute left-1/2 top-0 h-1/2 w-px origin-bottom bg-gradient-to-b from-accent-500 to-transparent" />
        </span>
        <span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500" />
      </div>
      <p className="text-[16px] font-medium">{label}</p>
      {steps && (
        <ol className="space-y-2 text-left text-[14px]">
          {steps.map((s, i) => (
            <li key={s} className={cn("flex items-center gap-3", i > step && "muted")}>
              <span className="w-4 text-center">{i < step ? "✓" : i === step ? <Spinner /> : "·"}</span>{s}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
export const Spinner = ({ className }: { className?: string }) => (
  <span aria-hidden="true" className={cn("inline-block size-3 animate-spin rounded-full border-2 border-current border-t-transparent", className)} />
);

/** Page de chargement plein écran (transition onboarding → radar). */
export function LoadingPage({ onDone }: { onDone: () => void }) {
  const steps = ["Lecture de ton profil", "Recherche des entreprises autour de toi", "Calcul du classement"];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = [900, 1800, 2700].map((ms, i) => window.setTimeout(() => (i < 2 ? setStep(i + 1) : onDone()), ms));
    return () => t.forEach(clearTimeout);
  }, [onDone]);
  return (
    <div className="grid min-h-dvh place-items-center bg-white px-6 dark:bg-win">
      <Loading label="On construit ton radar" steps={steps} step={step} />
    </div>
  );
}

/** Squelette d'une carte de la sélection. */
export function CompanyCardSkeleton() {
  return (
    <div className="card p-5">
      <div className="flex items-start gap-4">
        <Skeleton className="size-14 rounded-2xl" />
        <div className="flex-1 space-y-2.5"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-3.5 w-1/3" /><Skeleton className="mt-3 h-4 w-1/2" /></div>
      </div>
      <div className="mt-4 flex justify-end gap-3"><Skeleton className="h-8 w-24" /><Skeleton className="h-8 w-20" /></div>
    </div>
  );
}
/** Squelette de la carte à glisser. */
export function SwipeCardSkeleton() {
  return (
    <div className="swipe-card" style={{ cursor: "default" }} role="status" aria-label="Recherche des entreprises">
      <div className="flex items-center gap-4"><Skeleton className="size-14 rounded-2xl" /><div className="flex-1 space-y-2"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-3.5 w-1/3" /></div></div>
      <div className="mt-6 space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /></div>
      <Skeleton className="mt-8 h-3.5 w-1/2" />
      <div className="mt-3 space-y-2.5"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-11/12" /><Skeleton className="h-4 w-3/4" /></div>
    </div>
  );
}
