"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto grid max-w-[560px] justify-items-center gap-4 px-5 py-28 text-center">
      <h1 className="h2">Une erreur est survenue</h1>
      <p className="lede">Réessaie dans un instant. Si le problème continue, reviens plus tard.</p>
      <button className="btn btn-ink" type="button" onClick={reset}>Réessayer</button>
    </main>
  );
}
