/** Bloc de chargement. Donne-lui la taille du contenu final (h-…, w-…) pour éviter tout saut de mise en page. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton ${className}`} />;
}

/** Squelette d'une carte d'entreprise du radar (même gabarit que la vraie carte, à venir en phase 4). */
export function CompanyCardSkeleton() {
  return (
    <div className="card p-5">
      <div className="flex items-start gap-4">
        <Skeleton className="size-14 !rounded-2xl" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3.5 w-1/3" />
          <Skeleton className="mt-3 h-4 w-1/2" />
        </div>
      </div>
      <div className="mt-4 flex justify-end gap-3">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-20" />
      </div>
    </div>
  );
}
