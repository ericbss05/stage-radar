# Feuille de route et suite du projet

> Ce fichier n'est **pas** du journal : il regroupe tout ce qui est prospectif (phases à venir, « à faire », questions ouvertes, actions attendues de la part de l'utilisateur, décisions en attente). Le contenu vient de l'ancien `docs/JOURNAL.md`, repris tel quel ; seuls les titres `## Phase …` et `### Extraits …` ont été ajoutés pour le situer.
> Le journal des faits accomplis est dans [docs/journal/](journal/README.md).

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

### Extraits des sessions de la phase 1 (prospectif)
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

### Extraits du schéma de la phase 2 (prospectif)
- `applications.company_id` en cascade : supprimer une entreprise supprimerait des candidatures. Les entreprises ne sont pas supprimées par l'application ; à revoir (`RESTRICT`) avant la phase 7.
- Durées 30 jours / 6 mois : `lib/contacts/retention.ts` (testé). Le job de purge sur `expires_at` reste à écrire (phase 7/9).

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

## Points juridiques et éthiques ouverts
- Table `waitlist` : emails collectés avant le passage à WhatsApp. Conservation 12 mois et purge hebdomadaire en place (`/api/cron/purge`) ; à garder tant que la table n'est pas vide. Non vérifié : l'existence réelle de lignes en production.
- Pages légales : champs encore entre crochets dans `lib/legal.ts` (nom, SIREN, adresse…) ; textes à faire relire par un juriste avant ouverture publique.
- Vidéo de la landing : montre le logo de France Travail ; conditions d'usage non vérifiées (déjà noté dans le README). Alternative : retirer la scène ou utiliser une maquette neutre.
- Lien WhatsApp de contact en dur dans `lib/site.ts` (`WHATSAPP_CONTACT_URL`, un numéro de téléphone dans le code source public) : à déplacer en variable d'environnement ou à confirmer comme public.
- Prospection B2B par email (phases 7-8) : à instruire (base légale, opposition, source des adresses) ; préférer des sources officielles (API Insee/Sirene, API France Travail) au scraping.
