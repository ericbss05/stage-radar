import Link from "next/link";

export default function Footer() {
  return (
    <footer className="frame">
      <div className="pad flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <p className="flex items-center gap-2.5 font-semibold tracking-[-0.02em]">
          <span className="size-2 rounded-full bg-orange-500" aria-hidden="true" />
          Stage Radar
        </p>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem]" aria-label="Informations légales">
          <Link className="hover:underline" href="/mentions-legales">Mentions légales</Link>
          <Link className="hover:underline" href="/politique-de-confidentialite">Politique de confidentialité</Link>
        </nav>
      </div>
      <div className="hair-t pad py-6">
        <p className="caption">
          Projet en tout début de route, pas encore ouvert. Ce projet n’est ni affilié, ni approuvé par France Travail, l’Insee ou LinkedIn : leurs noms et logos appartiennent à leurs propriétaires. Entreprises de la vidéo : fictives.
        </p>
      </div>
    </footer>
  );
}
