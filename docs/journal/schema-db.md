# Schéma de la base

### Schéma de la base (21 tables, 14 énumérations)
Convention : clés `uuid` (`gen_random_uuid()`), `timestamptz`, `created_at`/`updated_at` sur les tables mutables, énumérations Postgres pour les états, `ON DELETE CASCADE` depuis `users` (16 clés en cascade ; 1 en `SET NULL` : `audit_events.user_id`), index sur toutes les clés étrangères (vérifié sur le catalogue : aucune clé sans index).

| Table | Rôle |
|---|---|
| `users` | Étudiant : id Clerk (unique), email, prénom, date de fin d'onboarding, `deleted_at`. Racine de la cascade. |
| `search_profiles` | Critères de recherche (1 par utilisateur) : type, durée, début, ville, rayon, secteurs, centre approximatif de la ville. |
| `search_profile_jobs` | 1 à 3 postes visés (position 1-3 + unicité = 3 maximum), référence métier et famille (vente/marketing). |
| `consents` | Historique append-only des consentements (type, accordé ou retiré, version du texte). Aucune IP. |
| `permissions` | 3 booléens par utilisateur (candidatures, joindre le CV, actualisation nocturne), tous à `false` par défaut. |
| `cv_documents` | Métadonnées du CV (état, nom affiché, date d'analyse, taille) ; `storage_key` nullable en attendant ta décision. |
| `cv_education`, `cv_experiences`, `cv_skills`, `cv_languages` | Caractéristiques extraites sans identité, une ligne par élément. |
| `companies` | Entreprises publiques, 1 ligne par SIREN (contrainte 9 chiffres), signal France Travail, source, date. Partagée. |
| `company_sites` | Site web par SIREN et statut de résolution (trouvé exige une URL). |
| `radar_entries` | Utilisateur × entreprise (unique) : 4 composantes + score (contrainte 0 à 1), raisons en texte, statut, fraîcheur. |
| `contact_lookups` | Demande de contact par entrée de radar et famille : état, type, intitulé du poste, fournisseur, crédits. Aucune donnée de décideur. |
| `contacts_cache` | Cache SIREN × famille : **email et prénom chiffrés**, vérification, `expires_at`. Jamais exposé à l'interface. |
| `applications` | Candidature : objet, corps, CV joint, état d'envoi, id du message chez le prestataire, dates. |
| `suppression_list` | Opposition : hash HMAC de l'email et/ou SIREN, raison. |
| `quota_usage` | Recherches de contact par utilisateur et par jour (clé composée). |
| `provider_credits` | Crédits consommés par fournisseur et par mois (clé composée). |
| `audit_events` | Événements sensibles, `metadata` sans donnée personnelle, `user_id` nul après suppression. |
| `waitlist` | Ancienne liste d'attente, **conservée** (1 ligne ; purge à 12 mois et désinscription toujours actives). |

Relations principales : `users` → `search_profiles` → `search_profile_jobs` ; `users` → `radar_entries` ← `companies` ; `radar_entries` → `contact_lookups` ; `companies` → `company_sites` ; `contacts_cache` rattaché au **SIREN**, sans clé étrangère, pour avoir sa propre durée de vie ; `applications` relie `users` et `companies`.

**Minimisation côté code.** `db/queries/contacts.ts` : `listLookupsForUser` (interface) ne sélectionne jamais `email_enc`/`first_name_enc` ; `getDeciderForSend` (envoi, serveur seulement) déchiffre et consulte la liste d'opposition. `exportMyData` sélectionne colonne par colonne et retire en plus toute clé interdite (filet de sécurité testé).

**Écarts de conception à connaître**
- `cv_extracted` en 4 tables plutôt qu'en JSONB : l'étudiant retire chaque élément un par un (DELETE ciblé), les lignes restent typées, l'export est simple. Coût : 4 tables au lieu d'une.
- `company_sites.siren` et `contacts_cache.siren` : clé métier (SIREN) plutôt que `company_id` ; le cache n'a volontairement pas de clé étrangère.
- `applications.company_id` en cascade : supprimer une entreprise supprimerait des candidatures. Les entreprises ne sont pas supprimées par l'application ; à revoir (`RESTRICT`) avant la phase 7.
- Durées 30 jours / 6 mois : `lib/contacts/retention.ts` (testé). Le job de purge sur `expires_at` reste à écrire (phase 7/9).

### Migrations appliquées
| Fichier | Contenu | Appliquée sur |
|---|---|---|
| `drizzle/0000_furry_marvel_zombies.sql` | 14 énumérations, 21 tables (waitlist idempotente), 56 index, 11 contraintes CHECK, 17 clés étrangères | base de dev Neon (2026-12-11) ; testée avant sur un schéma vide jetable (74 instructions, 21 tables, 17 clés) |

Vérification sur le catalogue Postgres après application : 21 tables, 14 enums, 56 index, 11 CHECK, clés étrangères `CASCADE` ×16 et `SET NULL` ×1, **0 clé étrangère sans index**, `drizzle.__drizzle_migrations` = 1 ligne, `waitlist` = 1 ligne.

### Stockage du CV : 3 options (décision attendue, `cv_documents.storage_key` reste nul)
| Option | Avantages | Coûts et limites | RGPD |
|---|---|---|---|
| **A · Stockage objet S3-compatible en Europe** (Scaleway, OVH, Cloudflare R2 région UE) avec chiffrement côté serveur + chiffrement applicatif avant dépôt | région UE choisie, suppression fiable par clé, pas de lien public, prix à l'usage très bas (quelques centimes pour des milliers de CV) | un compte et des clés de plus à gérer ; URLs signées à écrire | hébergeur européen, contrat de sous-traitance simple, localisation maîtrisée |
| **B · Vercel Blob** | intégré au déploiement, très rapide à brancher | région non choisie finement, accès par URL (à protéger), quota payant au-delà de l'offre gratuite | données potentiellement hors UE ou sous-traitant américain : à instruire |
| **C · Ne pas conserver le fichier** (seulement les caractéristiques extraites) | zéro stockage de document, risque minimal | impossible de joindre le CV d'origine aux candidatures : la permission « joindre le CV » disparaît | le plus simple |
**Recommandation : A** (stockage objet UE), avec le fichier chiffré par `lib/crypto.ts` avant dépôt et une URL signée de courte durée à l'envoi. Si tu veux livrer vite sans CV joint : C pour la bêta, A ensuite.
