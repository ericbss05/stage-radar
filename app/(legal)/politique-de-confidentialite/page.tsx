import type { Metadata } from "next";
import { LegalMail } from "@/components/marketing/LegalMail";
import { LegalShell } from "@/components/marketing/LegalShell";
import { LegalValue } from "@/components/marketing/LegalValue";
import { LEGAL as L } from "@/lib/constants/legal";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Comment Stage Radar traite vos données : inscription à la bêta via un canal WhatsApp, sans collecte par le site.",
  alternates: { canonical: "/politique-de-confidentialite" },
};

export default function Page() {
  return (
    <LegalShell title="Politique de confidentialité" updatedAt={L.updatedAt} other={{ href: "/mentions-legales", label: "Mentions légales" }}>
      <section>
        <h2>Qui est responsable de vos données ?</h2>
        <p><LegalValue>{L.name}</LegalValue>, entrepreneur individuel (EI), SIREN <LegalValue>{L.siren}</LegalValue>, <LegalValue>{L.address}</LegalValue>. Contact pour toute question sur vos données : <LegalMail email={L.email} />.</p>
      </section>
      <section>
        <h2>Quelles données collectons-nous, et pourquoi ?</h2>
        <p>Ce site <strong>ne collecte aucune donnée personnelle</strong> pour la bêta : il n’y a ni formulaire, ni compte, ni adresse email demandée. Pour rejoindre la bêta, vous suivez un lien d’invitation vers un <strong>canal WhatsApp</strong>, où nous publions les annonces et la date d’ouverture.</p>
        <p>Ce canal est fourni par WhatsApp (Meta). Le site ne reçoit ni votre numéro de téléphone, ni votre nom, ni la liste des abonnés : les données traitées lorsque vous rejoignez le canal le sont par Meta, selon sa <a href="https://www.whatsapp.com/legal/channels-privacy-policy" rel="noopener noreferrer">politique de confidentialité des chaînes WhatsApp</a>. Les abonnés d’un canal ne voient pas les numéros des autres abonnés.</p>
        <p>Aucune décision automatisée n’est prise à partir de ces données.</p>
      </section>
      <section>
        <h2>Et les adresses email déjà collectées ?</h2>
        <p>Avant le passage à WhatsApp, le site proposait de laisser son adresse email pour être prévenu de l’ouverture. Ce formulaire a été retiré : plus aucune adresse n’est collectée. Les adresses déjà enregistrées sont conservées jusqu’à leur suppression automatique, et avec elles :</p>
        <ul>
          <li>votre <strong>choix</strong> (stage, alternance ou les deux) ;</li>
          <li>la <strong>date de votre consentement</strong> et le texte que vous avez accepté, pour pouvoir prouver votre accord ;</li>
          <li>une <strong>empreinte irréversible de votre adresse IP</strong> (l’adresse elle-même n’est pas conservée), qui servait à limiter les inscriptions abusives ;</li>
          <li>un <strong>identifiant technique de désinscription</strong>, pour que vous puissiez vous retirer en un clic.</li>
        </ul>
        <p>Ces données reposent sur votre <strong>consentement</strong> (article 6.1.a du RGPD), que vous pouvez retirer à tout moment, sans que cela remette en cause ce qui a été fait avant.</p>
      </section>
      <section>
        <h2>Combien de temps les conservons-nous ?</h2>
        <p>Les adresses email déjà collectées sont supprimées automatiquement <LegalValue>{L.retention}</LegalValue> au plus tard après la date de votre inscription. Si vous vous désinscrivez, votre adresse est supprimée immédiatement. Pour la bêta sur WhatsApp, la durée de conservation de vos données dépend de Meta.</p>
      </section>
      <section>
        <h2>Qui y a accès ?</h2>
        <p>Uniquement l’éditeur et les prestataires techniques qui traitent les données pour son compte (sous-traitants) :</p>
        <ul>
          <li><strong>Neon, LLC</strong> (groupe Databricks) : hébergement de la base de données des adresses email déjà collectées ;</li>
          <li><strong>Vercel Inc.</strong> : hébergement du site ;</li>
          <li><LegalValue>{L.emailProvider}</LegalValue> : envoi d’emails aux personnes déjà inscrites par email.</li>
        </ul>
        <p>Vos données ne sont ni vendues ni cédées à des tiers. Meta (WhatsApp) agit pour son propre compte pour le canal, et non comme notre sous-traitant.</p>
      </section>
      <section>
        <h2>Vos données sortent-elles de l’Union européenne ?</h2>
        <p>La base de données est hébergée en <LegalValue>{L.dbRegion}</LegalValue>. Vercel est une société américaine : certaines opérations techniques peuvent donc impliquer un transfert hors de l’Union européenne, encadré par <LegalValue>{L.transferSafeguard}</LegalValue>.</p>
      </section>
      <section>
        <h2>Quels sont vos droits ?</h2>
        <p>Vous pouvez demander l’accès à vos données, leur rectification, leur effacement, la limitation ou l’opposition à leur traitement, ainsi que leur portabilité. Écrivez à <LegalMail email={L.email} /> : nous répondons sous un mois. Si vous avez laissé votre email, vous pouvez aussi vous désinscrire grâce au lien présent dans chaque email. Pour quitter le canal WhatsApp, utilisez les réglages de WhatsApp.</p>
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