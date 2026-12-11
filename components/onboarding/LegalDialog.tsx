"use client";

import { useEffect, useRef } from "react";
import { LEGAL, LEGAL_VERSION } from "@/lib/constants/legal";

export type LegalDoc = "cgu" | "privacy";

/**
 * Textes juridiques en BROUILLON, affichés dans une fenêtre native <dialog> : le navigateur gère le focus,
 * le fond inerte et la fermeture avec Échap. À faire relire avant la mise en ligne (voir docs/journal/juridique.md).
 */
export function LegalDialog({ doc, onClose, onAccept }: { doc: LegalDoc | null; onClose: () => void; onAccept?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (doc && !d.open) d.showModal();
    if (!doc && d.open) d.close();
  }, [doc]);

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="legal-title" className="m-auto w-[min(640px,calc(100vw-2rem))] rounded-[var(--radius-lg)] bg-paper p-0 text-ink shadow-relief backdrop:bg-ink/50">
      {doc && (
        <div className="max-h-[85dvh] overflow-auto p-6 sm:p-8">
          <h2 id="legal-title" className="h3">{doc === "cgu" ? "Conditions d’utilisation" : "Politique de confidentialité"}</h2>
          <p className="mt-1 text-[0.8125rem] text-ink-soft">Version {LEGAL_VERSION} · brouillon à faire relire avant mise en ligne</p>
          <div className="mt-5 space-y-4 text-[0.9375rem]">
            {doc === "cgu" ? (
              <>
                <p><b>1. Le service.</b> Stage Radar classe des entreprises selon leur probabilité de recruter et t’aide à leur envoyer une candidature. C’est un outil d’aide à la recherche.</p>
                <p><b>2. Aucune garantie.</b> Les classements sont des estimations fondées sur des données publiques. Ils ne garantissent ni un entretien, ni un stage, ni une alternance.</p>
                <p><b>3. Ton usage.</b> Le service est réservé à ton usage personnel. Tu t’engages à écrire de vrais messages, sans envoi massif ni relances automatiques.</p>
                <p><b>4. Ton compte.</b> Tu donnes des informations exactes et tu peux supprimer ton compte à tout moment.</p>
                <p><b>5. Évolution du service.</b> Le service est en bêta : il peut changer ou s’interrompre.</p>
                <p><b>6. Éditeur et contact.</b> {LEGAL.name} · {LEGAL.email}</p>
              </>
            ) : (
              <>
                <p><b>Responsable du traitement.</b> {LEGAL.name}, {LEGAL.email}.</p>
                <p><b>Données collectées.</b> Type de recherche, durée, début souhaité, postes visés, ville, code postal, rayon, secteurs. La position retenue est celle du centre de la commune, arrondie à environ 1 km : jamais ton adresse. Si tu ajoutes un CV : seules les informations extraites (compétences, outils, langues, études, expériences résumées) sont conservées, sans ton identité. Le fichier d’origine n’est pas conservé.</p>
                <p><b>Pourquoi.</b> Construire ton classement et trouver un interlocuteur. Si tu l’acceptes : t’envoyer les nouveautés de la bêta.</p>
                <p><b>Base légale.</b> Ton consentement (l’analyse du CV fait l’objet d’un consentement distinct), que tu peux retirer à tout moment.</p>
                <p><b>Durée de conservation.</b> {LEGAL.retention} au plus, puis suppression. Tu peux supprimer ton compte à tout moment.</p>
                <p><b>Destinataires et hébergement.</b> Aucune vente ni cession. L’analyse du CV se fait sur nos serveurs, sans envoi à un fournisseur d’intelligence artificielle. Base de données : {LEGAL.dbRegion}.</p>
                <p><b>Tes droits.</b> Accès, rectification, effacement, limitation, opposition, portabilité : {LEGAL.email}. Tu peux aussi saisir la CNIL.</p>
              </>
            )}
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" className="btn btn-soft" onClick={onClose}>Fermer</button>
            {doc === "cgu" && onAccept && <button type="button" className="btn btn-ink" onClick={onAccept}>J’ai lu et j’accepte</button>}
          </div>
        </div>
      )}
    </dialog>
  );
}
