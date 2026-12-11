# Journal · Phase 2 · Authentification (Clerk) et refonte de la base

Faits accomplis uniquement. Sessions les plus récentes en haut.

## 2026-12-11 (suite) · Maquette de référence, journal

- **Maquette** : `docs/maquette-vite/` (ajouté par l'utilisateur) vérifié. Il contenait un `node_modules/` (le dossier pesait 147 Mo) et un `tsconfig.tsbuildinfo` (cache ignoré par git) : les deux supprimés ; pas de `dist/` ni de fichier `.env*` ; aucune clé ni URL de connexion trouvée (`grep`). Il reste 41 fichiers, 388 Ko.
- **Ce qui parcourait la maquette** : `tsc` (inclusion `**/*.ts`) et Tailwind 4 (détection automatique des classes). Corrigé par `"exclude": ["node_modules", "docs"]` dans `tsconfig.json` et `@source not "../docs";` dans `app/globals.css` ; le CSS du site passe de 72 157 à 34 635 octets. ESLint (`ignores: docs/**`) et vitest (`exclude: docs/**`) l'ignoraient déjà ; le build Next ne le parcourt pas.
- **Vérifications après correction** : `npx tsc --noEmit` 0 erreur ; `npm run lint` 0 erreur ; `npm test` 30 tests passés, 1 ignoré ; `npm run build` compilé.
- **Journal** : `docs/JOURNAL.md` découpé en `docs/journal/` (commit `b67c8fe`), puis réorganisé : le journal ne garde que les faits accomplis, tout le prospectif est dans `docs/roadmap.md`. Les commentaires de `db/schema/cv.ts` et `lib/contacts/retention.ts` qui citaient l'ancien chemin ont été mis à jour (commentaires seulement). Vérification : toutes les lignes non vides de l'ancien journal se retrouvent dans `docs/journal/` ou `docs/roadmap.md`.
- **Commits** : `0bdeb02` (exclusion de `docs/` de `tsc` et de Tailwind), `7c5a57c` (ajout de la maquette), `b67c8fe` (premier découpage du journal), puis le commit de réorganisation « Découpe le journal en docs/journal/ ».

## 2026-12-11 · Clerk, schéma, migration, tests

**Commits** : `40db9fd` (journal : audit), `12a5747` (eslint, vitest, scripts `lint`/`test`), `1d12645` (Clerk : provider, middleware, pages, liens de la landing), `847e7be` (schéma Drizzle et migration `0000`), `372e3c0` (`lib/crypto` et tests), `3712c42` (`getCurrentUser`, webhook, suppression et export de compte, accès sans données de décideur), `ce6c94a` (middleware : redirection explicite ; test d'intégration de la cascade), `e7c88b6` (journal de phase 2).

### Journal de session · 2026-12-11
- **Fait**
  - Clerk : `ClerkProvider` (français, `afterSignOutUrl="/connexion"`), `middleware.ts`, pages `/connexion` et `/inscription` thémées, composant `SignOutControl` (prêt pour les Paramètres), liens de la landing.
  - Base : schéma en 14 fichiers, migration `0000` appliquée sur Neon, `lib/crypto.ts`, accès serveur, `getCurrentUser`, webhook, `deleteAccount`, `exportMyData`.
  - Outils : eslint 9 (script `lint`) et vitest (script `test`) ajoutés.
  - `/onboarding` et `(app)` créent la ligne `users` à la première visite ; `(app)` redirige vers `/onboarding` tant que `onboarding_completed_at` est vide (**conséquence : `/radar` et `/profil` sont inaccessibles jusqu'à la phase 3**, qui devra renseigner cette date).
- **Incident, en toute transparence.** Pour tester la migration sur un schéma vide, ma première tentative a créé par erreur une table vide `public.users` sur la base de dev (le SQL généré par Drizzle ne qualifie pas les noms de table). Le premier `db:migrate` a donc échoué sur « table déjà existante » (sans message clair). J'ai vérifié que `users` avait 0 ligne, je l'ai supprimée (c'était mon artefact, pas une donnée existante), puis j'ai relancé la migration avec succès. `waitlist` n'a jamais été touchée (1 ligne avant et après).
- **Hors consigne, à savoir** : `db:migrate` appliqué directement sur la base de dev (la seule base). Le test d'intégration `db/cascade.integration.test.ts` (activé par `RUN_DB_TESTS=1`) y écrit des lignes synthétiques puis les supprime ; il laisse 1 ligne d'`audit_events` (`account_deleted`, `user_id` nul, aucune donnée personnelle) : c'est précisément ce qu'il vérifie.

### Écarts avec le prompt (et pourquoi)
- **Maquette absente** : le thème Clerk reprend les tokens de `app/globals.css` (encre `#0b0b0c`, accent `#ff6b1a`, boutons ronds noirs, carte blanche, Inter). **Pas de thème sombre** : il n'existe nulle part dans le repo (`colorScheme: "light"`) ; à ajouter avec le thème sombre global.
- **`auth.protect()` remplacé** par `redirectToSignIn()` dans le middleware : `auth.protect()` renvoie un **404** à une requête qui n'est pas une navigation de navigateur (constaté avec curl). Le contrôle automatique demandé (redirection vers `/connexion`) n'était donc pas satisfait avec lui.
- **Pas de `svix`** : `@clerk/nextjs/webhooks` expose `verifyWebhook` (signature vérifiée, secret lu dans `CLERK_WEBHOOK_SIGNING_SECRET`). `svix` avait été installé puis retiré.
- **Clés de redirection** : j'ai utilisé les variables `…_FALLBACK_REDIRECT_URL` (et pas `…_FORCE_…`) : un utilisateur renvoyé vers la connexion depuis `/profil` revient sur `/profil`, et sinon va sur `/radar` (connexion) ou `/onboarding` (inscription). La déconnexion → `/connexion` n'a pas de variable dans cette version : c'est la prop `afterSignOutUrl` du provider.
- **Middleware nommé `middleware.ts`** : Next.js 15.5.29 (le nom `proxy.ts` n'existe qu'à partir de Next 16, confirmé par le code de `@clerk/nextjs` 7.13 et la doc Clerk).
- **Tables du prompt adaptées** : voir la section « Schéma » (notamment `permissions` séparée de `consents`, `cv_extracted` éclatée en 4 tables, `contacts_cache.outcome` pour mémoriser aussi les recherches sans résultat).
- **Driver Neon** : `neon-http` conservé (déjà en place, adapté aux fonctions serverless : une requête = un appel HTTP). Limite : pas de transaction interactive ; les écritures multi-tables d'une même opération (ex. suppression de compte) reposent sur les `ON DELETE CASCADE`, et l'audit est écrit avant la suppression. Si une vraie transaction devient nécessaire : `drizzle-orm/neon-serverless` (WebSocket) ou `db.batch`.
- **`db:push` non utilisé** pour les nouvelles tables (la table `waitlist` avait vraisemblablement été créée ainsi avant mon passage) ; tout passe par `db:generate` + `db:migrate`.
- **Migration `0000` éditée à la main** : `search_kind` et `waitlist` rendus idempotents (`DO … EXCEPTION`, `IF NOT EXISTS`) pour que la même migration marche sur une base vide et sur la base existante (décision A). Les autres instructions sont celles générées.
- **Pas de script de seed** (aucun besoin pour l'instant).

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

### Migrations appliquées
| Fichier | Contenu | Appliquée sur |
|---|---|---|
| `drizzle/0000_furry_marvel_zombies.sql` | 14 énumérations, 21 tables (waitlist idempotente), 56 index, 11 contraintes CHECK, 17 clés étrangères | base de dev Neon (2026-12-11) ; testée avant sur un schéma vide jetable (74 instructions, 21 tables, 17 clés) |

Vérification sur le catalogue Postgres après application : 21 tables, 14 enums, 56 index, 11 CHECK, clés étrangères `CASCADE` ×16 et `SET NULL` ×1, **0 clé étrangère sans index**, `drizzle.__drizzle_migrations` = 1 ligne, `waitlist` = 1 ligne.

### Dépendances ajoutées (nom · raison · poids installé)
| Paquet | Raison | Poids (node_modules) |
|---|---|---|
| `@clerk/nextjs` 7.13.0 (+ sous-paquets `@clerk/*`) | authentification | ~53 Mo pour `@clerk/*` ; le navigateur ne charge que le SDK nécessaire (pages d'authentification ≈ 150 kB de JS au premier chargement ; la landing reste à 106 kB) |
| `@clerk/localizations` 4.29.3 | textes en français (`frFR`) | petit |
| `vitest` 5.1.2 + `vite` | tests unitaires (dev) | ~3 Mo pour vitest, vite en plus |
| `eslint` 9, `eslint-config-next` 15.5.29, `@eslint/eslintrc` | `npm run lint` (dev) ; eslint 10 écarté (incompatible avec `eslint-config-next@15`) | dev seulement, 0 octet côté visiteur |
Déjà présents et utilisés : `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`, `dotenv`. Aucune dépendance de production hors Clerk et sa localisation.

### Vérifications (2026-12-11)
- `npm run lint` : 0 erreur, 0 avertissement.
- `npx tsc --noEmit` : 0 erreur.
- `npm test` : 30 tests passent (crypto 10, webhook 7, `getCurrentUser` 4, suppression/export 6, durées 3) ; 1 test d'intégration ignoré par défaut.
- `RUN_DB_TESTS=1 npx vitest run db` : **passe sur la vraie base** : suppression d'un utilisateur synthétique efface profil, postes, consentements, permissions, CV, radar, contacts demandés, candidatures, quotas ; l'audit survit avec `user_id` nul.
- `npm run build` : OK, 17 routes dont `/api/webhooks/clerk` et le middleware (95 kB).
- Contrôle de routes (`next start`, curl sans session) : `/`, `/connexion`, `/inscription`, pages légales = **200** ; `/radar`, `/profil`, `/onboarding`, `/chargement`, `/radar/x` = **307 vers `/connexion?redirect_url=…`** ; `POST /api/webhooks/clerk` sans signature = **400** (route publique, pas de redirection).
- Secrets : `git grep` (préfixes de clés Clerk, `whsec_`, `postgres://`) ne trouve que les exemples factices de `.env.example` ; `.env.local` non suivi ; la clé de dev n'apparaît nulle part dans git.
- **Non vérifié** : (1) parcours réel d'inscription, de connexion et de déconnexion : aucun navigateur piloté dans cette session et aucun compte jetable ; (2) rendu visuel des écrans Clerk (thème) ; (3) redirection d'un utilisateur **connecté** vers `/radar` depuis `/connexion` et vers `/onboarding` depuis `(app)` : le code est écrit, mais seulement vérifié par typage et par des tests de la logique, pas avec une vraie session ; (4) webhook réel de Clerk ; (5) `deleteAccount` contre l'API Clerk réelle (testé avec des doubles) ; (6) création paresseuse avec un vrai compte Clerk.

## 2026-12-11 · Audit de départ

### Audit (2026-12-11) · arrêt, puis décision A de ta part
Branche `phase-2-auth-db`, créée depuis `phase-1-marketing`. Rien n'a été modifié (code ni base).

**Constats**
- Next.js installé : **15.5.29** (le fichier de middleware s'appelle donc `middleware.ts`, à confirmer dans la doc Clerk au moment de l'étape 1). React 19.1.
- `package.json` : `drizzle-orm ^0.44`, `drizzle-kit ^0.31`, `@neondatabase/serverless ^1.0`, `dotenv` déjà présents ; scripts `db:generate`, `db:migrate`, `db:push`, `db:studio` déjà présents ; **aucun** script `lint`/`test`, ni eslint, ni framework de test, ni Clerk.
- Existant côté base : `drizzle.config.ts` (schéma `./db/schema.ts`, sortie `./drizzle`), `db/index.ts` (`getDb()` paresseux, driver `neon-http`), `db/schema.ts` (une seule table `waitlist`). **Pas de dossier `drizzle/`** : aucune migration n'a jamais été générée, la table a donc été créée autrement (probablement `db:push`).
- Code qui utilise `waitlist` : `app/actions.ts` (désinscription) et `app/api/cron/purge/route.ts` (purge à 12 mois).
- Variables présentes dans `.env.local` (noms seulement) : `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `IP_HASH_SALT`, `CRON_SECRET`, `WHATSAPP_CHANNEL_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`. **Absentes** : `DATA_ENCRYPTION_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`.
- Base Neon réelle (lecture seule : catalogue + `count(*)`) : PostgreSQL 18.7, région **eu-central-1** (Francfort). Une seule table : `public.waitlist` = **1 ligne**.
- `docs/maquette-vite/` toujours **absent** (voir conflit 1 de la phase 1) : le thème des écrans Clerk ne pourra pas s'appuyer sur `Auth.tsx`.

**Pourquoi je m'arrête**
1. La base contient des données (1 ligne dans `waitlist`, probablement une adresse email d'inscrit) : règle d'arrêt de la mission.
2. Conflit technique en plus : comme aucune migration n'existe, le premier `db:generate` produirait un `CREATE TABLE waitlist` qui échouerait sur cette base (la table existe déjà), et le prompt demande une « refonte complète ».

**Options proposées**
- **A · Conserver `waitlist` et ajouter les nouvelles tables (recommandé).** `waitlist` reste dans le schéma ; la migration initiale est générée puis ajustée pour que la création de `waitlist` soit `IF NOT EXISTS` (ou la migration est marquée comme déjà appliquée pour cette table). Rien n'est supprimé, le cron de purge et la désinscription continuent de marcher. La table disparaîtra d'elle-même avec la purge à 12 mois, ou à ta demande.
- **B · Branche Neon.** Tu crées une branche Neon (copie de la base) ; je migre et teste dessus, `waitlist` reste intacte sur la branche principale. Utile si tu veux tester sans aucun risque ; demande de changer `DATABASE_URL` dans `.env.local`.
- **C · Écrasement.** Sauvegarde (export de la ligne) puis suppression de `waitlist` et repartir d'une base vide. Déconseillé : détruit la seule trace de consentement existante sans nécessité.

Pas de sauvegarde automatique faite : elle exigerait de lire l'adresse email, ce que je n'ai pas fait.

**Décision reçue : A.** `waitlist` est conservée (1 ligne toujours présente après toutes les opérations ci-dessous). Les autres questions (maquette, eslint, vitest) étant restées sans réponse, j'ai pris mes recommandations : travail sans maquette (tokens de `globals.css`), ajout d'eslint et de vitest.
