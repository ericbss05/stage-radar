# Stage Radar : site Next.js

Landing page de Stage Radar : Next.js 15 (App Router), Tailwind CSS 4, Drizzle ORM et Neon (PostgreSQL). L'inscription à la bêta passe par un canal WhatsApp : le site ne collecte plus d'email.

> Ce projet a été écrit sans pouvoir installer les paquets ni lancer `next build` (réseau coupé là où il a été préparé). La syntaxe et le rendu des composants ont été vérifiés, mais pas le build complet : lance `npm run typecheck` puis `npm run build` en premier et corrige ce qui remonte.

## Démarrage

```bash
npm install
cp .env.example .env.local     # puis remplis les valeurs
npm run db:push                # crée la table « waitlist » dans Neon
npm run dev                    # http://localhost:3000
```

## Brancher Neon (ton lien)

1. Crée un projet sur neon.tech. Choisis une région européenne (Francfort `eu-central-1` ou Londres) : les données restent dans l'UE.
2. Neon > **Connect** : copie l'adresse **pooled** (contient `-pooler`) dans `DATABASE_URL`, et l'adresse **directe** dans `DATABASE_URL_UNPOOLED` (utilisée par `drizzle-kit`).
3. `IP_HASH_SALT` : une chaîne secrète (`openssl rand -hex 32`).
4. `NEXT_PUBLIC_SITE_URL` : l'adresse finale du site (SEO : canonical, sitemap, image de partage).
5. `WHATSAPP_CHANNEL_URL` : lien d'invitation du canal WhatsApp de la bêta (voir plus bas).
6. `npm run db:push` crée la table. Pour les vrais environnements, préfère `npm run db:generate` puis `npm run db:migrate` (migrations versionnées dans `drizzle/`).
7. Voir ou exporter les emails : `npm run db:studio` ou la console SQL de Neon (`select email, kind, created_at from waitlist;`).

Sur Vercel, ajoute les mêmes variables dans **Settings > Environment Variables**, et mets la région des fonctions sur `fra1`.

## Ce qui est en place

**Inscription à la bêta : canal WhatsApp** (`components/marketing/BetaJoin.tsx`, `Banner.tsx`, `Header.tsx`)
- Le hero, la bannière et l'en-tête pointent vers le lien d'invitation du canal (`target="_blank" rel="noopener noreferrer"`). Le site ne collecte aucune donnée pour la bêta et ne reçoit pas les numéros.
- Le lien vient de la variable **`WHATSAPP_CHANNEL_URL`** (lue dans `lib/constants/site.ts`, export `WHATSAPP_CHANNEL_URL`). Elle est intégrée au build : après l'avoir changée sur Vercel, redéploie.
- **Si la variable est absente ou vide**, le build ne casse pas : le bouton du hero s'affiche désactivé (« Le canal WhatsApp ouvre bientôt. »), et le bouton de l'en-tête ainsi que le lien de la bannière sont masqués. Pense donc à la renseigner en production.

**Table `waitlist` : conservée, en lecture seule côté site**
- L'ancien formulaire et la Server Action `subscribe` sont retirés : plus aucune écriture dans la table.
- La table et ses données restent, car des emails existent déjà et la durée de conservation de `RETENTION_MONTHS` (12 mois) doit continuer de s'appliquer : la purge automatique (voir plus bas) est inchangée.
- La désinscription (`/desinscription?token=…`, `unsubscribe` dans `app/actions.ts`) reste active pour les emails déjà collectés.
- Quand la table est vide (12 mois après le dernier inscrit), tu pourras supprimer la table, la purge, la page de désinscription et `zod` (devenu inutilisé).

**SEO**
- `app/layout.tsx` : titre et description, Open Graph, Twitter, canonical, robots, `lang="fr"`, thème.
- Données structurées JSON-LD (`WebSite` et `WebApplication`), `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`.
- Image de partage et favicon générés (`opengraph-image.tsx`, `icon.tsx`).
- Police Inter auto-hébergée par `next/font` (aucune requête vers Google), logos via `next/image`, vidéo en `preload="none"` avec poster, cache long sur les fichiers statiques, en-têtes de sécurité (`next.config.ts`).

**Contenu** : volontairement minimal pour un projet qui démarre : un hero avec le bouton vers le canal WhatsApp, la vidéo, un contact LinkedIn, et les pages légales (`/mentions-legales`, `/politique-de-confidentialite`). Textes dans `components/marketing/Hero.tsx`, nom et description dans `lib/constants/site.ts`.

## Purge automatique

Un cron Vercel (`vercel.json`) appelle `GET /api/cron/purge` chaque dimanche à 03h00 UTC (compatible plan Hobby). Il supprime les inscrits (emails collectés avant le passage à WhatsApp) dont le consentement a plus de `RETENTION_MONTHS` mois (12, défini dans `lib/constants/legal.ts`), comme promis dans la politique de confidentialité.

**Configuration**
1. Génère un secret : `openssl rand -hex 32`.
2. Dans Vercel > **Settings > Environment Variables**, ajoute `CRON_SECRET` avec cette valeur (Production), puis redéploie. Vercel l'envoie alors automatiquement en `Authorization: Bearer …`.
3. Sans `CRON_SECRET`, la route renvoie 500 et ne purge rien.

**Tester en local** (avec `CRON_SECRET` dans `.env.local`, serveur lancé par `npm run dev`) :

```bash
curl -H "Authorization: Bearer TON_SECRET" http://localhost:3000/api/cron/purge
# {"deleted":0}
```

Sans l'en-tête, la réponse est 401.

## À faire avant de lancer pour de vrai

- **Pages légales : remplis `lib/constants/legal.ts` une seule fois** (nom, SIREN, adresse, email, téléphone, TVA, région Neon, durée de conservation, prestataire d'emails, encore cité pour les inscrits existants). Les champs encore entre crochets s'affichent en jaune sur les pages. Fais relire par un juriste.
- Remplace `LINKEDIN_URL` dans `lib/constants/site.ts` par ton vrai lien LinkedIn.
- Renseigne `WHATSAPP_CHANNEL_URL` dans `.env.local` et dans Vercel, puis teste le bouton.
- La vidéo montre le logo de France Travail : vérifie leurs conditions d'usage avant la mise en ligne publique, ou retire cette scène.
- Remplace `public/stage-radar-vsl.mp4` si tu refais la vidéo (musique synthétisée, à remplacer par une piste libre de droits si tu préfères).
