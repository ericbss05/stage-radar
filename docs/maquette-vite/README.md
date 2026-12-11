# Stage Radar · maquette Vite + React + shadcn/ui

Maquette complète : landing, onboarding (5 étapes), application (radar à swiper, fiche, envoi, profil, CV, paramètres).
Données fictives, aucune API appelée. Pas d'onglet « Démo ».

## Lancer
npm install
npm run dev      # http://localhost:5173
npm run build    # sortie dans dist/ (HashRouter : fonctionne en fichier statique)

## Routes (HashRouter)
#/  landing · #/connexion · #/inscription · #/onboarding · #/chargement (page de chargement) · #/app/radar · #/app/profil

## Où est quoi
- src/components/ui : composants shadcn/ui (button, card, dialog, input, switch, tabs, badge, skeleton), écrits à la main avec Radix + cva.
  `components.json` est fourni : `npx shadcn@latest add <composant>` fonctionnera chez toi.
- src/components/Loading.tsx : <Loading/>, <LoadingPage/>, squelettes de cartes.
- src/lib/store.tsx : état de l'app (entreprises, recherche de contact, quota 5/jour, CV, consentements) et simulations.
- src/lib/data.ts : entreprises fictives, postes, logos générés.

## Simulations (remplacer par de vrais appels plus tard)
- Quota atteint : la file reprend après 20 s (« demain » simulé).
- Rafraîchissement nocturne : 2 nouvelles entreprises arrivent ~45 s après le premier classement.

## Authentification (Clerk)
Pages #/connexion et #/inscription (email + mot de passe, Google, code email à 6 chiffres) : maquettes visuelles.
En vrai : <SignIn/> et <SignUp/> de @clerk/clerk-react, thémés avec `appearance` aux couleurs Relief.
