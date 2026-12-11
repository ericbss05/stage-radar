# À faire de mon côté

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
