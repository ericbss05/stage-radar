# Dépendances et services

### Dépendances ajoutées (nom · raison · poids installé)
| Paquet | Raison | Poids (node_modules) |
|---|---|---|
| `@clerk/nextjs` 7.13.0 (+ sous-paquets `@clerk/*`) | authentification | ~53 Mo pour `@clerk/*` ; le navigateur ne charge que le SDK nécessaire (pages d'authentification ≈ 150 kB de JS au premier chargement ; la landing reste à 106 kB) |
| `@clerk/localizations` 4.29.3 | textes en français (`frFR`) | petit |
| `vitest` 5.1.2 + `vite` | tests unitaires (dev) | ~3 Mo pour vitest, vite en plus |
| `eslint` 9, `eslint-config-next` 15.5.29, `@eslint/eslintrc` | `npm run lint` (dev) ; eslint 10 écarté (incompatible avec `eslint-config-next@15`) | dev seulement, 0 octet côté visiteur |
Déjà présents et utilisés : `drizzle-orm`, `drizzle-kit`, `@neondatabase/serverless`, `dotenv`. Aucune dépendance de production hors Clerk et sa localisation.

## À brancher (listés, rien n'est branché)
| Service | Phase | Variables |
|---|---|---|
| Clerk | 2 : branché (clés de dev) ; webhook à créer | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`, 4 variables d'URL |
| Chiffrement | 2 : clé de dev locale | `DATA_ENCRYPTION_KEY` |
| Inngest | 7 | `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY` |
| Sentry | 10 | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` |
| PostHog | 10 | `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` |
| Neon + Drizzle | en place : schéma complet migré | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` |
