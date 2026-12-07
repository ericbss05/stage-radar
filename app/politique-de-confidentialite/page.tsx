import type { Metadata } from "next";
import LegalShell, { Mail, V } from "@/components/LegalShell";
import { LEGAL as L } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Comment Stage Radar traite votre adresse email pour vous prévenir de son ouverture.",
  alternates: { canonical: "/politique-de-confidentialite" },
};

export default function Page() {
  return (
    <LegalShell title="Politique de confidentialité" updatedAt={L.updatedAt} other={{ href: "/mentions-legales", label: "Mentions légales" }}>
      <section>
        <h2>Qui est responsable de vos données ?</h2>
        <p><V>{L.name}</V>, entrepreneur individuel (EI), SIREN <V>{L.siren}</V>, <V>{L.address}</V>. Contact pour toute question sur vos données : <Mail email={L.email} />.</p>
      </section>
      <section>
        <h2>Quelles données collectons-nous, et pourquoi ?</h2>
        <p>Lorsque vous réservez votre place, nous enregistrons :</p>
        <ul>
          <li>votre <strong>adresse email</strong>, pour vous prévenir une seule fois de l’ouverture de Stage Radar ;</li>
          <li>votre <strong>choix</strong> (stage, alternance ou les deux), pour adapter le service ;</li>
          <li>la <strong>date de votre consentement</strong> et le texte que vous avez accepté, pour pouvoir prouver votre accord ;</li>
          <li>une <strong>empreinte irréversible de votre adresse IP</strong> (l’adresse elle-même n’est pas conservée), pour limiter les inscriptions abusives ;</li>
          <li>un <strong>identifiant technique de désinscription</strong>, pour que vous puissiez vous retirer en un clic.</li>
        </ul>
        <p>Fournir votre email est facultatif, mais sans lui nous ne pouvons pas vous prévenir de l’ouverture. Aucune décision automatisée n’est prise à partir de ces données.</p>
      </section>
      <section>
        <h2>Sur quelle base légale ?</h2>
        <p>Votre <strong>consentement</strong> (article 6.1.a du RGPD), donné en cochant la case du formulaire. Vous pouvez le retirer à tout moment, sans que cela remette en cause ce qui a été fait avant.</p>
      </section>
      <section>
        <h2>Combien de temps les conservons-nous ?</h2>
        <p>Jusqu’à l’envoi de l’email d’ouverture, puis au maximum <V>{L.retention}</V> après votre inscription, sauf si vous créez un compte. Passé ce délai, votre adresse est supprimée. Si vous vous désinscrivez, elle est supprimée immédiatement.</p>
      </section>
      <section>
        <h2>Qui y a accès ?</h2>
        <p>Uniquement l’éditeur et les prestataires techniques qui traitent les données pour son compte (sous-traitants) :</p>
        <ul>
          <li><strong>Neon, LLC</strong> (groupe Databricks) : hébergement de la base de données ;</li>
          <li><strong>Vercel Inc.</strong> : hébergement du site ;</li>
          <li><V>{L.emailProvider}</V>.</li>
        </ul>
        <p>Vos données ne sont ni vendues ni cédées à des tiers.</p>
      </section>
      <section>
        <h2>Vos données sortent-elles de l’Union européenne ?</h2>
        <p>La base de données est hébergée en <V>{L.dbRegion}</V>. Vercel est une société américaine : certaines opérations techniques peuvent donc impliquer un transfert hors de l’Union européenne, encadré par <V>{L.transferSafeguard}</V>.</p>
      </section>
      <section>
        <h2>Quels sont vos droits ?</h2>
        <p>Vous pouvez demander l’accès à vos données, leur rectification, leur effacement, la limitation ou l’opposition à leur traitement, ainsi que leur portabilité. Écrivez à <Mail email={L.email} /> : nous répondons sous un mois. Vous pouvez aussi vous désinscrire à tout moment grâce au lien présent dans chaque email.</p>
        <p>Si vous estimez que vos droits ne sont pas respectés, vous pouvez déposer une réclamation auprès de la CNIL : <a href="https://www.cnil.fr/fr/plaintes" rel="noopener noreferrer">cnil.fr/fr/plaintes</a>.</p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>Ce site n’utilise aucun cookie publicitaire ni outil de mesure d’audience. Si cela change, cette page sera mise à jour et votre accord sera demandé avant tout dépôt.</p>
      </section>
      <section>
        <h2>Public concerné</h2>
        <p>Ce service est réservé aux personnes majeures.</p>
      </section>
    </LegalShell>
  );
}