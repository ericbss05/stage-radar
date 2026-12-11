# Décisions techniques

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
- 2026-12-11 · Exclure `docs/` de `tsc` et de l'analyse Tailwind (`exclude` + `@source not`) · la maquette ne doit ni être typée avec le site ni gonfler le CSS (72 157 → 34 635 octets) · alternative écartée : laisser le scan automatique.
- 2026-12-11 · Journal = faits accomplis dans `docs/journal/` ; prospectif dans `docs/roadmap.md` · éviter qu'un journal de travail se transforme en liste de tâches · alternative écartée : un seul fichier `docs/JOURNAL.md` (puis un découpage mêlant journal et feuille de route).
