# Journal · Phase 1 · Marketing (landing)

Faits accomplis uniquement. Sessions les plus récentes en haut.

### Journal des sessions

**Commits de la session** : `621bf76` (journal et audit initial), `af968e2` (route groups, tri de `components/`), `9437371` (base de la landing : noindex par variable, lien d'évitement, titres, nettoyage).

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
