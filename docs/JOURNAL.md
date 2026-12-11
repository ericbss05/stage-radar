# Journal d'avancement · Stage Radar

## Résumé (à mettre à jour à chaque session)
- Phase en cours : 2 · Clerk + refonte de la base (branche `phase-2-auth-db`, code terminé, vérifications faites sauf parcours navigateur)
- Dernière mise à jour : 2026-12-11
- Prochaine action : tu pousses la branche, tu fais les réglages Clerk et la clé de production (section « À faire de mon côté ») et tu tranches le stockage du CV ; ensuite phase 3 (onboarding).
- Blocages / décisions attendues de ma part : stockage du CV (3 options plus bas) ; parcours d'inscription réel à tester par un humain ; conflits 1, 3, 4 de la phase 1 toujours ouverts (les 2 et 5 sont réglés par cette phase).

## Feuille de route
| # | Phase | Statut |
|---|-------|--------|
| 1 | Marketing (landing) | en cours |
| 2 | Authentification (Clerk) : connexion, inscription, protection des routes (app) | en cours : code et tests faits, parcours navigateur non vérifié |
| 3 | Onboarding (5 étapes, données fictives puis réelles) | à faire |
| 4 | Coque de l'app + Radar (swipe, sélection, fiche) sur données fictives | à faire |
| 5 | Profil, CV, paramètres, envoi de candidature (UI) | à faire |
| 6 | Base de données (Neon + Drizzle), schéma, persistance | en cours : schéma et migration `0000` faits et prouvés (voir Phase 2) ; persistance par écran à faire en phases 3 à 5 |
| 7 | Pipeline de données (Inngest) : entreprises, site web, décideur | à faire |
| 8 | Envoi des emails (domaine, SPF/DKIM, désinscription, liste de suppression) | à faire |
| 9 | Juridique et RGPD : textes, registre, durées de conservation, suppression de compte | à faire |
| 10 | Observabilité et lancement (Sentry, PostHog, tests, déploiement) | à faire |

Statuts possibles : à faire · en cours · bloqué · terminé.

## Phase 1 · Marketing (landing)

### Audit initial
État constaté le 2026-12-10 sur `main` (commit `1636548`), avant toute modification.

**Pages et routes**
- `/` (`app/page.tsx`) : landing = Banner + Header + Hero (vidéo) + Contact + Footer.
- `/mentions-legales`, `/politique-de-confidentialite` : pages légales **réelles**, remplies depuis `lib/legal.ts` (certains champs encore entre crochets).
- `/desinscription` : page + Server Action `unsubscribe` (`app/actions.ts`) pour les emails déjà collectés dans la table `waitlist`.
- `/api/cron/purge` : purge hebdomadaire (cron Vercel, `vercel.json`) des inscrits de plus de 12 mois.
- Fichiers de métadonnées : `icon.tsx`, `opengraph-image.tsx`, `manifest.ts`, `robots.ts`, `sitemap.ts`.
- Absents : `not-found.tsx`, `error.tsx`, `/connexion`, `/inscription`, `/onboarding`, `/radar`, `/profil`.

**Composants (`components/`, 10 fichiers, tous à plat) et qui les importe**
| Composant | Importé par | Remarque |
|---|---|---|
| Banner, Header, Hero, Contact, Footer | `app/page.tsx` | landing |
| BetaJoin | Hero (import relatif `./BetaJoin`) | contient une **copie** de l'icône WhatsApp |
| WhatsAppIcon | Contact | doublon de l'icône dans BetaJoin ; `id="wa-icon-gradient"` dupliqué dans la page |
| GlassPointer (`"use client"`) | `app/layout.tsx` | utile seulement si `.glass*` présent (landing) |
| JsonLd | `app/layout.tsx` | |
| LegalShell (exporte aussi `V`, `Mail`) | pages légales | 3 composants dans un fichier, export default |
- Aucun `components/ui`, aucun shadcn/ui, aucun `lib/utils.ts` (`cn()`), aucun `hooks/`.

**Styles, polices, tokens**
- Tailwind 4 (`@import "tailwindcss"` + `@theme` dans `app/globals.css`, 214 lignes). Pas de `tailwind.config`.
- Police Inter via `next/font/google` (auto-hébergée, OK).
- Tokens présents : `paper`, `ink`, `ink-soft`, `panel`, `win`, `orange-100/300/500/700`, rayons, ombres « relief ». **Pas de thème sombre** (pas de classe `dark`, pas de `sr-theme`), `colorScheme: "light"`.
- Couleurs en dur : nombreuses (`#fff`, `rgb(...)` dans `globals.css`, `slate-*`/`amber-*` dans `LegalShell`, fills de l'icône WhatsApp qui sont des couleurs de marque).

**Dépendances (`package.json`)**
- Utilisées : next, react, react-dom, tailwindcss, @tailwindcss/postcss, typescript, @types/*, drizzle-orm, @neondatabase/serverless, drizzle-kit, dotenv (`drizzle.config.ts`).
- **Inutilisée : `zod`** (aucun import ; le README le dit déjà).
- **Absentes** : eslint (donc pas de script `lint`), shadcn/ui et ses dépendances, Clerk, Inngest, Sentry, PostHog.

**Autres**
- `public/linkedin-in.png` : non référencé dans le code (seulement dans une règle de cache de `next.config.ts`).
- Base : `db/schema.ts` (table `waitlist`), `db/index.ts` (connexion paresseuse Neon).
- `.env.example` existe déjà (valeurs d'exemple, pas de secret). `.env.local` est ignoré par git.
- Dossier `scripts/` vide. Pas de dossier `drizzle/` (migrations non générées).
- Référence de départ : `npx tsc --noEmit` OK ; `npm run build` OK (12 pages).
- **`docs/maquette-vite/` n'existe pas dans le repo** (ni sur disque, ni dans git). Non vérifié : tout ce qui dépend de la maquette.

### Conflits prompt / repo (à trancher)
Le prompt demande de s'arrêter sur ces points ; je garde le comportement actuel du repo en attendant.

1. **Maquette absente** (`docs/maquette-vite/`). Impossible de s'y référer pour le thème sombre, les tokens, les écrans.
   - Option A : tu ajoutes le dossier au repo ; je reprends ensuite (recommandé, rien d'urgent en phase 1).
   - Option B : on continue sans maquette ; les tokens restent ceux de `globals.css`.
2. **Boutons « Rejoindre la bêta »** : le prompt demande `/inscription` ; le repo envoie vers le **canal WhatsApp** (choix récent, commit `061a16e`, sans collecte de données par le site). Il n'y a pas de bouton « Se connecter ».
   - Option A : garder WhatsApp pendant la bêta, activer `/inscription` en phase 2 quand Clerk existe (recommandé : `/inscription` n'est qu'une coquille, un visiteur y arriverait sur une page vide).
   - Option B : pointer vers la coquille maintenant.
3. **Pages légales** : le prompt demande des pages vides dans `(marketing)/(legal)` ; le repo a de vraies pages avec leur propre en-tête/pied (`LegalShell`). Les mettre dans le layout marketing doublerait en-tête et pied. Les pages « conditions » n'existent pas.
   - Option A : groupe `(legal)` frère de `(marketing)`, contenu et URL inchangés, pas de page « conditions » vide (recommandé, fait).
   - Option B : les imbriquer dans `(marketing)` et refaire `LegalShell` (changement visuel).
4. **« Ne branche pas Drizzle »** : Neon, Drizzle, `waitlist`, cron de purge et désinscription sont déjà en place et servent à des données réelles (RGPD : conservation 12 mois). Je ne touche pas à ce code, je le déplace seulement si nécessaire.
   - Option A : conserver tel quel jusqu'à la phase 6 (recommandé).
   - Option B : le retirer maintenant (risque : perte de la purge et de la désinscription alors que des emails existent peut-être).
5. **`npm run lint` impossible** : eslint n'est pas installé, pas de script. Je n'ajoute pas de dépendance sans ton accord.
   - Option A : ajouter `eslint` + `eslint-config-next` (devDependencies, ~ 40 Mo installés, 0 octet côté visiteur) (recommandé).
   - Option B : se contenter de `tsc` et `build`.
6. **`components/ui/` (shadcn)** : aucune primitive n'existe ; shadcn n'est pas installé. Je ne crée pas de dossier vide. Il sera créé en phase 2/3 quand un écran en a besoin (`shadcn init` ajoute `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`).

### Journal des sessions
#### 2026-12-10 · Audit, route groups, tri des composants, qualité de base
- Fait :
  - Audit écrit (ci-dessus). Branche `phase-1-marketing`.
  - `app/` en route groups : `(marketing)` (layout : lien d'évitement, JSON-LD, GlassPointer, Banner, Header, Footer), `(legal)` (mentions, confidentialité, désinscription ; URL inchangées), `(auth)` (`/connexion`, `/inscription`), `(onboarding)` (`/onboarding`), `(app)` (`/radar`, `/profil`), plus `not-found.tsx` et `error.tsx`. Les coquilles affichent un titre et « En construction · phase N », sont en `noindex`, sans logique.
  - `components/` : `marketing/` (Banner, BetaJoin, Contact, Footer, GlassPointer, Header, Hero, JsonLd, LegalShell, LegalValue, LegalMail, WhatsAppIcon) et `shared/` (Brand, UnderConstruction). Exports nommés, imports `@/`, un composant par fichier (LegalShell éclaté en 3). `lib/site.ts` et `lib/legal.ts` déplacés dans `lib/constants/`.
  - Landing : le `<h2>` du sous-titre (qui précédait le h2 de « Contact » sans être une section) est devenu un `<p>` de même style ; lien « Aller au contenu » ; métadonnées en `noindex` + `robots.txt` « Disallow: / » tant que `SITE_INDEXABLE` n'est pas `true`.
  - `.env.example` complété (SITE_INDEXABLE + variables des phases 2, 7, 10, vides).
- Supprimé : dépendance `zod` (aucun import) ; `public/linkedin-in.png` (non référencé) et sa règle de cache dans `next.config.ts` ; copie de l'icône WhatsApp dans `BetaJoin` (remplacée par `WhatsAppIcon`, identifiant de dégradé désormais unique via `useId`).
- Dépendances ajoutées : aucune.
- Décisions prises (et pourquoi) :
  - `(legal)` frère de `(marketing)` : évite le doublon d'en-tête/pied (conflit 3).
  - Boutons bêta laissés sur WhatsApp, aucun bouton « Se connecter » ajouté (conflit 2).
  - Pas de `components/ui/` ni `lib/utils.ts` : rien n'en a besoin tant que shadcn n'est pas installé (conflit 6).
  - `WhatsAppIcon` classé dans `marketing/` : seul le marketing l'utilise (règle 3).
- Fichiers principaux touchés : `app/**` (route groups), `components/marketing/*`, `components/shared/*`, `lib/constants/*`, `.env.example`, `next.config.ts`, `package.json`.
- Vérifications :
  - `npx tsc --noEmit` : OK.
  - `npm run build` : OK, 15 pages.
  - `npm run lint` : **KO, script inexistant** (eslint non installé, conflit 5).
  - Parcours via `next start` (curl) : `/`, `/connexion`, `/inscription`, `/onboarding`, `/radar`, `/profil`, `/mentions-legales`, `/politique-de-confidentialite`, `/desinscription` = 200 ; URL inconnue = 404 ; `robots.txt` = `Disallow: /`.
  - Comparaison HTML avant/après de `/` : seules différences = noindex, lien d'évitement, h2→p, icône WhatsApp (attributs width/height → classe `size-5`), pastille du pied dans un `<span>`. Pages légales : le JSON-LD n'y figure plus (il est dans le layout marketing).
  - **Non vérifié** : rendu visuel (aucune capture 1440/390, clair/sombre : pas de navigateur piloté dans cette session), console navigateur, contrastes AA, sous-titres de la vidéo (aucune piste `<track>` : à traiter), `next/image` (aucune image dans la landing hors poster de vidéo), thème sombre (n'existe pas dans le repo).
- Reste à faire : captures et contrôle visuel ; contrastes AA (texte `white/55` sur fond sombre, `ink-soft` sur `panel`) ; sous-titres de la vidéo ; tokens (couleurs `slate-*`/`amber-*` de `LegalShell`, `#fff` en dur dans `globals.css`) ; mettre à jour le README (reste des anciens chemins) ; `sitemap.ts` liste encore les pages légales alors que le site est en noindex.
- Questions pour moi : les 6 conflits ci-dessus. Aussi : veux-tu que `/desinscription` reste dans `(legal)` ?


### Critères de fin de phase
- [x] Route groups en place, URL `/` inchangée (build + curl 200 sur `/` et les autres routes ; `(legal)` placé en frère de `(marketing)`, voir conflit 3)
- [ ] Composants triés (ui / shared / marketing), code mort supprimé : marketing/ et shared/ faits, code mort supprimé ; `ui/` non créé (conflit 6)
- [ ] Landing visuellement identique, métadonnées et accessibilité vérifiées : HTML comparé, métadonnées vérifiées ; rendu visuel et contrastes non vérifiés
- [ ] lint, tsc, build sans erreur : tsc OK, build OK, lint absent (conflit 5)
- [x] `.env.example` créé, services à brancher listés (voir `.env.example`, bas de fichier)

## À brancher (listés, rien n'est branché)
| Service | Phase | Variables |
|---|---|---|
| Clerk | 2 : branché (clés de dev) ; webhook à créer | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`, 4 variables d'URL |
| Chiffrement | 2 : clé de dev locale | `DATA_ENCRYPTION_KEY` |
| Inngest | 7 | `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` |
| Sentry | 10 | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` |
| PostHog | 10 | `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` |
| Neon + Drizzle | en place : schéma complet migré | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` |

## Phase 2 · Authentification (Clerk) + refonte de la base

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
- `applications.company_id` en cascade : supprimer une entreprise supprimerait des candidatures. Les entreprises ne sont pas supprimées par l'application ; à revoir (`RESTRICT`) avant la phase 7.
- Durées 30 jours / 6 mois : `lib/contacts/retention.ts` (testé). Le job de purge sur `expires_at` reste à écrire (phase 7/9).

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

### Comment brancher le webhook Clerk
1. En local : lance un tunnel (par exemple `cloudflared tunnel --url http://localhost:3000` ou ngrok) et prends l'URL publique ; en production : l'URL du déploiement.
2. Clerk Dashboard > Webhooks > Add Endpoint : URL `https://<ton-domaine>/api/webhooks/clerk`, événements `user.created`, `user.updated`, `user.deleted`.
3. Copie le « Signing Secret » (`whsec_…`) dans `.env.local` (et dans les variables Vercel) sous `CLERK_WEBHOOK_SIGNING_SECRET`, puis redémarre.
4. Teste avec « Send test event » ; réponse attendue 200. Tant que ce n'est pas branché, `getCurrentUser()` crée la ligne à la première visite, mais une **suppression faite depuis le tableau de bord Clerk n'effacera pas les données** (c'est le webhook `user.deleted` qui le fait) : à brancher avant tout vrai utilisateur.

### Stockage du CV : 3 options (décision attendue, `cv_documents.storage_key` reste nul)
| Option | Avantages | Coûts et limites | RGPD |
|---|---|---|---|
| **A · Stockage objet S3-compatible en Europe** (Scaleway, OVH, Cloudflare R2 région UE) avec chiffrement côté serveur + chiffrement applicatif avant dépôt | région UE choisie, suppression fiable par clé, pas de lien public, prix à l'usage très bas (quelques centimes pour des milliers de CV) | un compte et des clés de plus à gérer ; URLs signées à écrire | hébergeur européen, contrat de sous-traitance simple, localisation maîtrisée |
| **B · Vercel Blob** | intégré au déploiement, très rapide à brancher | région non choisie finement, accès par URL (à protéger), quota payant au-delà de l'offre gratuite | données potentiellement hors UE ou sous-traitant américain : à instruire |
| **C · Ne pas conserver le fichier** (seulement les caractéristiques extraites) | zéro stockage de document, risque minimal | impossible de joindre le CV d'origine aux candidatures : la permission « joindre le CV » disparaît | le plus simple |
**Recommandation : A** (stockage objet UE), avec le fichier chiffré par `lib/crypto.ts` avant dépôt et une URL signée de courte durée à l'envoi. Si tu veux livrer vite sans CV joint : C pour la bêta, A ensuite.

### À faire de mon côté
**Clerk (tableau de bord ; je n'y ai rien modifié)**
- [ ] Méthodes de connexion : email + mot de passe, **Google**, **code par email** activés (Configure > User & authentication). Vérifie aussi que le prénom est demandé à l'inscription (utilisé pour personnaliser le message).
- [ ] Chemins (Configure > Paths) : page de connexion `/connexion`, inscription `/inscription`, après connexion `/radar`, après inscription `/onboarding`, après déconnexion `/connexion`. Le code les fournit déjà par variables d'environnement ; les mettre aussi dans le tableau de bord évite les surprises.
- [ ] Domaines : ajouter le domaine de production (instance « Production »). Les clés actuelles de `.env.local` sont celles de **développement**.
- [ ] Webhook : créer l'endpoint (voir « Comment brancher le webhook Clerk »), récupérer `whsec_…`.
- [ ] Vérifier la région des données Clerk (voir points juridiques).
**Variables**
- [ ] `CLERK_WEBHOOK_SIGNING_SECRET` : absent de `.env.local` (le webhook est écrit et testé avec un secret factice).
- [ ] `DATA_ENCRYPTION_KEY` : **une clé de développement jetable a été générée et ajoutée à `.env.local` uniquement** (jamais affichée, jamais dans git). Les données chiffrées avec elle seront perdues si tu la changes ; aucune donnée chiffrée n'existe encore. Pour la production : `openssl rand -base64 32`, stockée dans les variables Vercel, **sauvegardée dans un gestionnaire de secrets** (perdre la clé = perdre les contacts chiffrés), jamais changée sans plan de rotation.
- [ ] Les 4 variables d'URL Clerk (`NEXT_PUBLIC_CLERK_SIGN_IN_URL`, etc.) sont dans `.env.example` ; je les ai ajoutées à `.env.local`. À copier dans Vercel.
**Décisions**
- [ ] Stockage du CV (A, B ou C).
- [ ] Ajouter `docs/maquette-vite/` si tu veux un thème fidèle à `Auth.tsx` (conflit 1 de la phase 1).
- [ ] Faire tester par quelqu'un (toi) : inscription avec un compte jetable jusqu'à `/onboarding`, déconnexion, connexion, puis visite de `/connexion` une fois connecté.

### Points juridiques ouverts (phase 2)
- **Base légale de la conservation des adresses de décideurs** : intérêt légitime (prospection B2B) à documenter avec un test de mise en balance ; vérifier la nature de l'adresse (nominative professionnelle ou générique) et la source (données publiques ou fournisseur). 30 jours non utilisée / 6 mois utilisée sans réponse : durées à valider.
- **Information des décideurs** : leur dire d'où vient leur adresse, qui les contacte et comment s'opposer, au plus tard au premier message (article 14 du RGPD) : lien d'opposition dans chaque envoi, alimentant `suppression_list` ; page publique dédiée à prévoir (phase 8/9).
- **Durée de conservation du CV d'origine** : non fixée ; proposition à instruire : suppression à la suppression du compte, ou après N mois d'inactivité, et avec retrait de l'autorisation « joindre le CV ». À écrire dans la politique de confidentialité.
- **Localisation** : base Neon en **eu-central-1 (Francfort)** (constaté). Clerk : région d'hébergement non vérifiée (probablement hors UE, sous-traitant américain) → vérifier le contrat, les clauses types, et l'indiquer dans la politique de confidentialité ; envisager l'impact sur le consentement.
- **Consentements** : textes versionnés à rédiger (`consents.text_version`) ; l'analyse du CV par l'IA suppose un sous-traitant d'IA à nommer et à encadrer.
- **Candidatures et contenu** : les messages envoyés (`applications.body`) sont des données personnelles de l'étudiant conservées ; durée à fixer.
- **Table `audit_events`** : conservée après la suppression du compte, sans donnée personnelle ; à mentionner et durée à fixer.
- **Table `waitlist`** : toujours 1 ligne ; à purger ou conserver selon la politique (voir points ouverts de la phase 1).

### Critères de fin de phase 2
- [x] Clerk installé, provider français, middleware qui protège `(app)` et `(onboarding)` (preuve : 307 vers `/connexion` sur 5 chemins)
- [x] Pages `/connexion` et `/inscription` avec `<SignIn />` et `<SignUp />` thémées (rendu visuel non vérifié)
- [x] Schéma complet migré sur Neon, contraintes et index vérifiés au catalogue
- [x] `lib/crypto.ts` testé ; webhook testé (signature invalide → 400, événement valide → effet) ; `getCurrentUser`, `deleteAccount`, `exportMyData` testés avec doubles ; cascade prouvée sur la vraie base
- [x] lint, tsc, tests, build sans erreur
- [ ] Parcours inscription / connexion / déconnexion réel : **non fait** (pas de navigateur ni de compte jetable) → la phase reste « en cours »

## Phase 3 · Onboarding
(à remplir)

## Phase 4 · Coque de l'app + Radar
(à remplir)

## Phase 5 · Profil, CV, paramètres, envoi
(à remplir)

## Phase 6 · Base de données
(à remplir)

## Phase 7 · Pipeline de données
(à remplir)

## Phase 8 · Envoi des emails
(à remplir)

## Phase 9 · Juridique et RGPD
(à remplir)

## Phase 10 · Observabilité et lancement
(à remplir)

## Décisions d'architecture (ADR courtes)
- 2026-12-10 · Route groups `(marketing)`, `(legal)`, `(auth)`, `(onboarding)`, `(app)` · séparer les layouts sans changer les URL · alternative écartée : tout imbriquer dans `(marketing)` (doublon d'en-tête sur les pages légales).

- 2026-12-11 · Conserver `waitlist` et ajouter les nouvelles tables · rien de détruit, purge et désinscription continuent · alternatives écartées : branche Neon (changement de `DATABASE_URL`), écrasement (perd la preuve de consentement).
- 2026-12-11 · Redirection explicite `redirectToSignIn()` dans le middleware · `auth.protect()` renvoie 404 aux requêtes hors navigateur · alternative écartée : `auth.protect()`.
- 2026-12-11 · `getCurrentUser()` = session Clerk → upsert en base, mis en cache par requête (`react.cache`) · aucun identifiant n'est jamais lu depuis le navigateur · alternative écartée : stocker l'id utilisateur en cookie/paramètre.
- 2026-12-11 · Webhook via `verifyWebhook` de Clerk · pas de dépendance supplémentaire · alternative écartée : `svix` direct.
- 2026-12-11 · Chiffrement applicatif AES-256-GCM, nonce par valeur, préfixe `v1:` · email et prénom de décideur illisibles même avec un accès à la base · alternatives écartées : `pgcrypto` (la clé passerait par SQL), chiffrement de disque seul (insuffisant face à une fuite de requêtes).
- 2026-12-11 · Liste d'opposition par HMAC-SHA256 de l'email (clé dérivée par HKDF) · pas d'email en clair, pas de retrouvaille par dictionnaire sans la clé · alternative écartée : SHA-256 simple (rejouable).
- 2026-12-11 · `contacts_cache` sans clé étrangère, clé métier SIREN × famille · durée de vie propre, purge par `expires_at` · alternative écartée : lien vers `companies`.
- 2026-12-11 · Extraction du CV en 4 tables · retrait élément par élément · alternative écartée : un JSONB.
- 2026-12-11 · Driver `neon-http` conservé · aucune transaction interactive nécessaire pour l'instant (cascade en base) · alternative : `neon-serverless` (WebSocket) si besoin.
- 2026-12-11 · eslint 9 + vitest · eslint 10 incompatible avec `eslint-config-next@15` ; jest écarté (plus lourd à configurer en TypeScript ESM).

## Points juridiques et éthiques ouverts
- Table `waitlist` : emails collectés avant le passage à WhatsApp. Conservation 12 mois et purge hebdomadaire en place (`/api/cron/purge`) ; à garder tant que la table n'est pas vide. Non vérifié : l'existence réelle de lignes en production.
- Pages légales : champs encore entre crochets dans `lib/legal.ts` (nom, SIREN, adresse…) ; textes à faire relire par un juriste avant ouverture publique.
- Vidéo de la landing : montre le logo de France Travail ; conditions d'usage non vérifiées (déjà noté dans le README). Alternative : retirer la scène ou utiliser une maquette neutre.
- Lien WhatsApp de contact en dur dans `lib/site.ts` (`WHATSAPP_CONTACT_URL`, un numéro de téléphone dans le code source public) : à déplacer en variable d'environnement ou à confirmer comme public.
- Prospection B2B par email (phases 7-8) : à instruire (base légale, opposition, source des adresses) ; préférer des sources officielles (API Insee/Sirene, API France Travail) au scraping.
