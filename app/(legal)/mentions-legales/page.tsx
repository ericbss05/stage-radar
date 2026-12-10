import type { Metadata } from "next";
import Link from "next/link";
import { LegalMail } from "@/components/marketing/LegalMail";
import { LegalShell } from "@/components/marketing/LegalShell";
import { LegalValue } from "@/components/marketing/LegalValue";
import { LEGAL as L } from "@/lib/constants/legal";

export const metadata: Metadata = {
  title: "Mentions légales",
  description: "Éditeur, directeur de la publication et hébergeurs du site Stage Radar.",
  alternates: { canonical: "/mentions-legales" },
};

export default function Page() {
  return (
    <LegalShell title="Mentions légales" updatedAt={L.updatedAt} other={{ href: "/politique-de-confidentialite", label: "Politique de confidentialité" }}>
      <section>
        <h2>Éditeur du site</h2>
        <dl>
          <dt>Nom</dt><dd><LegalValue>{L.name}</LegalValue>, entrepreneur individuel (EI)</dd>
          <dt>Nom commercial</dt><dd>Stage Radar</dd>
          <dt>SIREN</dt><dd><LegalValue>{L.siren}</LegalValue></dd>
          <dt>Adresse</dt><dd><LegalValue>{L.address}</LegalValue></dd>
          <dt>Email</dt><dd><LegalMail email={L.email} /></dd>
          <dt>Téléphone</dt><dd><LegalValue>{L.phone}</LegalValue></dd>
          <dt>TVA intracommunautaire</dt><dd><LegalValue>{L.vat}</LegalValue></dd>
        </dl>
      </section>
      <section>
        <h2>Directeur de la publication</h2>
        <p><LegalValue>{L.name}</LegalValue>, en qualité d’éditeur du site.</p>
      </section>
      <section>
        <h2>Hébergement</h2>
        <dl>
          <dt>Site web</dt>
          <dd>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis Site : <a href="https://vercel.com" rel="noopener noreferrer">vercel.com</a>.</dd>
          <dt>Base de données</dt>
          <dd>Neon, LLC (groupe Databricks). Région d’hébergement : <LegalValue>{L.dbRegion}</LegalValue>. Site : <a href="https://neon.tech" rel="noopener noreferrer">neon.tech</a>.</dd>
        </dl>
      </section>
      <section>
        <h2>Propriété intellectuelle</h2>
        <p>Les textes, la vidéo, la mise en page et le nom « Stage Radar » sont la propriété de l’éditeur. Toute reproduction sans autorisation écrite est interdite, sauf courte citation avec mention de la source.</p>
        <p>Les noms et logos de France Travail, de l’Insee et de LinkedIn appartiennent à leurs propriétaires respectifs. Stage Radar n’est ni affilié ni approuvé par ces organismes. Les entreprises citées dans la vidéo de présentation sont fictives.</p>
      </section>
      <section>
        <h2>Données personnelles et cookies</h2>
        <p>Le traitement de votre adresse email est décrit dans la <Link href="/politique-de-confidentialite">politique de confidentialité</Link>. Ce site n’utilise ni cookie publicitaire ni outil de mesure d’audience.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>Pour toute question ou signalement, écrivez à <LegalMail email={L.email} />.</p>
      </section>
    </LegalShell>
  );
}