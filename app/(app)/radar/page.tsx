import { CompanyCardSkeleton } from "@/components/shared/Skeleton";

// PROVISOIRE (phase 3) : le radar est construit en phase 4. Cette page d'attente évite une page vide
// juste après l'onboarding. À remplacer, pas à étendre.
export default function Page() {
  return (
    <section className="max-w-2xl">
      <h1 className="h3">Ton radar arrive bientôt</h1>
      <p className="mt-2 text-ink-soft">Ton profil est enregistré. Le classement des entreprises autour de toi est en cours de construction.</p>
      <div className="mt-8 space-y-4" role="status" aria-label="Ton radar arrive bientôt">
        <CompanyCardSkeleton />
        <CompanyCardSkeleton />
      </div>
    </section>
  );
}
