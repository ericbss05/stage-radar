# Journal · Phase 3 · Onboarding

Faits accomplis uniquement.

## 2026-12-12 · Plusieurs localisations (branche `phase-3-multi-locations`)
Étape 3 : 1 à 3 localisations, chacune avec sa commune (suggestions BAN) et son rayon ; ajout et retrait de lignes, doublons refusés, erreurs par ligne ; récapitulatif « Zones ». Migration `0002_search_locations` appliquée à la base de dev (nouvelle table + reprise des profils existants comme localisation n° 1, aucun DROP). Export et cascade de suppression couvrent la table. Vérifications : lint, `tsc`, build OK ; `RUN_DB_TESTS=1 npx vitest run` : 10 fichiers, 85 tests passent (dont ordre, remplacement, doublon, ligne introuvable, plafond de 3). **Non vérifié** : rendu et parcours dans un navigateur connecté ; la reprise des profils existants n'a pas pu être contrôlée sur des données réelles (aucun profil complet en base de dev).

## 2026-12-11 · Onboarding en 5 étapes branché sur la base (branche `phase-3-onboarding`)

**Parcours.** `/onboarding?etape=1…5` (groupe `(onboarding)`), étape et reprise calculées depuis la base (`lib/onboarding/steps.ts`). `/radar` et `/profil` renvoient déjà vers `/onboarding` sans `onboarding_completed_at` (layout `(app)`) ; `/onboarding` renvoie vers `/radar` une fois terminé ; sans session le middleware renvoie vers `/connexion`. `/chargement` : réservée aux onboardings terminés, 2 étapes réelles puis redirection vers `/radar`.
**Étapes.** 1 consentements (historique, version `LEGAL_VERSION`) · 2 recherche (sélecteur de postes avec recherche, 1 à 3) · 3 zone (suggestions BAN, rayon 5–100 km par pas de 5, secteurs, schéma animé) · 4 CV facultatif (voir, corriger, ajouter, supprimer chaque caractéristique, tout supprimer) · 5 récapitulatif modifiable, validation par `db.batch` (permissions par défaut + `onboarding_completed_at`, idempotent).
**CV.** `lib/cv/` : contrôle serveur du type (MIME + octets) et de la taille (10 Mo), extraction PDF (unpdf) et DOCX (mammoth), retrait de l'identité (e-mail, téléphone, liens, adresse, naissance, nom), analyseur local déterministe, interface `CvAnalyzer` (ne reçoit que du texte `RedactedText`), interface `CvStorage` sans implémentation. Fichier jamais conservé ; aucun appel externe ; erreurs à message fixe, rien de journalisé.
**Base.** Migration `0001_onboarding_phase3` appliquée à la base de dev (3 ajouts, aucun DROP) : `search_profiles.postcode`, `cv_skills.kind`, table `rate_limits`. La purge hebdomadaire supprime aussi les compteurs de plus d'un jour. L'export inclut le type des caractéristiques ; code postal et nouvelles tables sont couverts par l'export et par la cascade de `deleteAccount` (testé).
**Radar provisoire.** `/radar` affiche « Ton radar arrive bientôt » avec squelettes : **page provisoire**, remplacée en phase 4.
**Sécurité.** Server Actions : session via `getCurrentUser`, entrées `unknown` validées par Zod, requêtes toujours filtrées par `user_id`. Limites de débit en base : CV 8/heure, recherche de ville 40/minute, par utilisateur. Sentry n'est pas installé : rien à désactiver.
**Réglages.** `serverActions.bodySizeLimit = 11mb` (envoi du CV).

**Vérifications**
- `npm run lint` : 0 erreur ; `npx tsc --noEmit` : 0 erreur ; `npm run build` : OK (`/onboarding` 151 kB de premier chargement).
- `RUN_DB_TESTS=1 npx vitest run` : 9 fichiers, 82 tests passent, dont l'intégration sur la base de dev (consentements, parcours et transaction finale, CV avec/sans consentement, isolation de deux utilisateurs, limite de débit, export et suppression) ; utilisateurs synthétiques supprimés à la fin. Sans `RUN_DB_TESTS`, les tests de base sont ignorés.
- Serveur de dev + `curl` sans session : `/` et `/connexion` = 200 ; `/onboarding`, `/onboarding?etape=3`, `/chargement`, `/radar`, `/profil` = 307 vers `/connexion?redirect_url=…`.
- **Non vérifié** : parcours réel avec un compte Clerk (redirections d'un utilisateur connecté, tous les écrans), rendu visuel à 390 et 1440 px (aucune capture : il faut une session), Safari et Firefox, lecteur d'écran, appel réel à la BAN depuis l'application (l'API répond en `curl`, le module est testé avec un faux `fetch`), analyse de vrais CV (seuls des CV inventés ont servi : précision de l'extraction inconnue), DOCX très compressé (risque d'archive piégée : seuls la taille du fichier et la longueur du texte sont plafonnées).
