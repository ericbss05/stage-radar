# Stage Radar : site Next.js

Landing page de Stage Radar : Next.js 15 (App Router), Tailwind CSS 4, Drizzle ORM et Neon (PostgreSQL) pour récolter les emails de la liste d'attente.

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
5. `npm run db:push` crée la table. Pour les vrais environnements, préfère `npm run db:generate` puis `npm run db:migrate` (migrations versionnées dans `drizzle/`).
6. Voir ou exporter les emails : `npm run db:studio` ou la console SQL de Neon (`select email, kind, created_at from waitlist;`).

Sur Vercel, ajoute les mêmes variables dans **Settings > Environment Variables**, et mets la région des fonctions sur `fra1`.

## Ce qui est en place

**Inscription** (`app/actions.ts`, `components/SignupForm.tsx`)
- Server Action : validation Zod, email mis en minuscules, doublon traité sans révéler qui est inscrit.
- Preuve de consentement enregistrée : date + texte exact accepté.
- Anti-abus : champ piège invisible, et 5 inscriptions par heure et par IP. L'IP est hachée (SHA-256 + sel), jamais stockée en clair.
- Un jeton de désinscription par ligne, et une page `/desinscription?token=…` qui supprime l'email. Mets ce lien dans chaque email envoyé.

**SEO**
- `app/layout.tsx` : titre et description, Open Graph, Twitter, canonical, robots, `lang="fr"`, thème.
- Données structurées JSON-LD (`WebSite` et `WebApplication`), `app/sitemap.ts`, `app/robots.ts`, `app/manifest.ts`.
- Image de partage et favicon générés (`opengraph-image.tsx`, `icon.tsx`).
- Police Inter auto-hébergée par `next/font` (aucune requête vers Google), logos via `next/image`, vidéo en `preload="none"` avec poster, cache long sur les fichiers statiques, en-têtes de sécurité (`next.config.ts`).

**Contenu** : volontairement minimal pour un projet qui démarre : un hero, l'inscription, la vidéo, un contact LinkedIn, et les pages légales (`/mentions-legales`, `/politique-de-confidentialite`). Textes dans `components/Hero.tsx`, nom et description dans `lib/site.ts`.

## Purge automatique

Un cron Vercel (`vercel.json`) appelle `GET /api/cron/purge` chaque dimanche à 03h00 UTC (compatible plan Hobby). Il supprime les inscrits dont le consentement a plus de `RETENTION_MONTHS` mois (12, défini dans `lib/legal.ts`), comme promis dans la politique de confidentialité.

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

- **Pages légales : remplis `lib/legal.ts` une seule fois** (nom, SIREN, adresse, email, téléphone, TVA, région Neon, durée de conservation, prestataire d'emails). Les champs encore entre crochets s'affichent en jaune sur les pages. Fais relire par un juriste.
- Remplace `LINKEDIN_URL` dans `lib/site.ts` par ton vrai lien LinkedIn.
- Recommandé : double opt-in (email de confirmation) pour prouver que l'adresse appartient bien à la personne. Il faudra un service d'envoi (Resend, Brevo…) et une colonne `confirmed_at`.
- La vidéo montre le logo de France Travail : vérifie leurs conditions d'usage avant la mise en ligne publique, ou retire cette scène.
- Remplace `public/stage-radar-vsl.mp4` si tu refais la vidéo (musique synthétisée, à remplacer par une piste libre de droits si tu préfères).
