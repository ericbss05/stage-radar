import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto grid max-w-[560px] gap-4 px-5 py-28 text-center">
      <h1 className="h2">Page introuvable</h1>
      <p className="lede">Cette page n’existe pas ou a été déplacée.</p>
      <Link className="text-[0.9375rem] underline underline-offset-4" href="/">← Retour à l’accueil</Link>
    </main>
  );
}
