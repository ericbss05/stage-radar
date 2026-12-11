# Journal d'avancement · Stage Radar

## Résumé (à mettre à jour à chaque session)
- Phase en cours : 1 · Marketing (landing)
- Dernière mise à jour : 2026-12-10
- Prochaine action : trancher les 6 conflits ci-dessous, puis captures visuelles et contrôle des contrastes ; ensuite phase 2 (Clerk)
- Blocages / décisions attendues de ma part : 6 conflits entre le prompt et le repo réel (section « Conflits prompt / repo »). Aucun n'a été tranché en silence : la valeur actuelle du repo est conservée en attendant.

## Feuille de route
| # | Phase | Statut |
|---|-------|--------|
| 1 | Marketing (landing) | en cours |
| 2 | Authentification (Clerk) : connexion, inscription, protection des routes (app) | à faire |
| 3 | Onboarding (5 étapes, données fictives puis réelles) | à faire |
| 4 | Coque de l'app + Radar (swipe, sélection, fiche) sur données fictives | à faire |
| 5 | Profil, CV, paramètres, envoi de candidature (UI) | à faire |
| 6 | Base de données (Neon + Drizzle), schéma, persistance | à faire |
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
| Clerk | 2 | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` |
| Inngest | 7 | `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` |
| Sentry | 10 | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` |
| PostHog | 10 | `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` |
| Neon + Drizzle | déjà en place (waitlist) | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` |

## Phase 2 · Authentification (Clerk) + refonte de la base

### Audit (2026-12-11) · ARRÊT : décision attendue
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

**Options (aucune appliquée)**
- **A · Conserver `waitlist` et ajouter les nouvelles tables (recommandé).** `waitlist` reste dans le schéma ; la migration initiale est générée puis ajustée pour que la création de `waitlist` soit `IF NOT EXISTS` (ou la migration est marquée comme déjà appliquée pour cette table). Rien n'est supprimé, le cron de purge et la désinscription continuent de marcher. La table disparaîtra d'elle-même avec la purge à 12 mois, ou à ta demande.
- **B · Branche Neon.** Tu crées une branche Neon (copie de la base) ; je migre et teste dessus, `waitlist` reste intacte sur la branche principale. Utile si tu veux tester sans aucun risque ; demande de changer `DATABASE_URL` dans `.env.local`.
- **C · Écrasement.** Sauvegarde (export de la ligne) puis suppression de `waitlist` et repartir d'une base vide. Déconseillé : détruit la seule trace de consentement existante sans nécessité.

Pas de sauvegarde automatique faite : elle exigerait de lire l'adresse email, ce que je n'ai pas fait.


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

## Points juridiques et éthiques ouverts
- Table `waitlist` : emails collectés avant le passage à WhatsApp. Conservation 12 mois et purge hebdomadaire en place (`/api/cron/purge`) ; à garder tant que la table n'est pas vide. Non vérifié : l'existence réelle de lignes en production.
- Pages légales : champs encore entre crochets dans `lib/legal.ts` (nom, SIREN, adresse…) ; textes à faire relire par un juriste avant ouverture publique.
- Vidéo de la landing : montre le logo de France Travail ; conditions d'usage non vérifiées (déjà noté dans le README). Alternative : retirer la scène ou utiliser une maquette neutre.
- Lien WhatsApp de contact en dur dans `lib/site.ts` (`WHATSAPP_CONTACT_URL`, un numéro de téléphone dans le code source public) : à déplacer en variable d'environnement ou à confirmer comme public.
- Prospection B2B par email (phases 7-8) : à instruire (base légale, opposition, source des adresses) ; préférer des sources officielles (API Insee/Sirene, API France Travail) au scraping.
