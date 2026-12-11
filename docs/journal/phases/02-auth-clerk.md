# Phase 2 · Authentification (Clerk) + refonte de la base

**Objectif** : connexion et inscription avec Clerk, protection des routes `(app)` et `(onboarding)`, liaison Clerk ↔ base, schéma complet de la base (Neon + Drizzle).
**Statut** : en cours : code, migration et tests faits ; parcours réel dans un navigateur non vérifié.
Transversaux liés : [schéma de la base](../schema-db.md) · [dépendances](../dependances.md) · [décisions](../decisions.md) · [juridique](../juridique.md) · [à faire de mon côté](../a-faire-de-mon-cote.md).

## Audit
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

## Journal des sessions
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

## Critères de fin
- [x] Clerk installé, provider français, middleware qui protège `(app)` et `(onboarding)` (preuve : 307 vers `/connexion` sur 5 chemins)
- [x] Pages `/connexion` et `/inscription` avec `<SignIn />` et `<SignUp />` thémées (rendu visuel non vérifié)
- [x] Schéma complet migré sur Neon, contraintes et index vérifiés au catalogue
- [x] `lib/crypto.ts` testé ; webhook testé (signature invalide → 400, événement valide → effet) ; `getCurrentUser`, `deleteAccount`, `exportMyData` testés avec doubles ; cascade prouvée sur la vraie base
- [x] lint, tsc, tests, build sans erreur
- [ ] Parcours inscription / connexion / déconnexion réel : **non fait** (pas de navigateur ni de compte jetable) → la phase reste « en cours »

## Questions ouvertes
- Stockage du CV : voir [schéma de la base](../schema-db.md#stockage-du-cv--3-options-décision-attendue-cv_documentsstorage_key-reste-nul).
- Réglages Clerk, webhook, clé de chiffrement : voir [à faire de mon côté](../a-faire-de-mon-cote.md).
