/**
 * INTERFACE SEULE, sans implémentation, pour la phase d'envoi des candidatures.
 *
 * Phase 3 : le fichier d'origine n'est PAS conservé. Il est lu en mémoire pour extraire des caractéristiques,
 * puis abandonné (minimisation : on ne garde que ce dont le service a besoin pour classer les entreprises).
 *
 * Quand l'envoi de candidatures avec CV en pièce jointe sera construit (phase 8), une implémentation devra :
 *  - exiger un consentement distinct et explicite (permissions.attach_cv) AVANT d'écrire quoi que ce soit ;
 *  - chiffrer le fichier au repos (clé séparée de la base) ;
 *  - stocker en Union européenne, sans URL publique : accès uniquement par URL signée de courte durée ;
 *  - supprimer le fichier quand l'étudiant le retire ou supprime son compte (et avant : l'inclure dans `deleteAccount`) ;
 *  - ne jamais journaliser le contenu ni le nom du fichier.
 * Le choix du stockage reste ouvert (voir docs/roadmap.md).
 */
export interface CvStorage {
  /** Enregistre le fichier chiffré ; renvoie une clé opaque, à ranger dans `cv_documents.storage_key`. */
  put(userId: string, bytes: Uint8Array, mime: string): Promise<{ storageKey: string }>;
  /** Lecture réservée à l'envoi d'une candidature de cet utilisateur. */
  get(userId: string, storageKey: string): Promise<Uint8Array>;
  /** Suppression définitive (retrait du CV, suppression du compte). */
  remove(userId: string, storageKey: string): Promise<void>;
}
