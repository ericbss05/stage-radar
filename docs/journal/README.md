# Journal d'avancement · Stage Radar

## Résumé
- Phase en cours : 2 · Clerk + refonte de la base (branche `phase-2-auth-db`, code terminé, vérifications faites sauf parcours navigateur)
- Dernière mise à jour : 2026-12-11
- Prochaine action : tu pousses la branche, tu fais les réglages Clerk et la clé de production (section « À faire de mon côté ») et tu tranches le stockage du CV ; ensuite phase 3 (onboarding).
- Blocages / décisions attendues de ma part : stockage du CV (3 options plus bas) ; parcours d'inscription réel à tester par un humain ; conflits 1, 3, 4 de la phase 1 toujours ouverts (les 2 et 5 sont réglés par cette phase).

## Feuille de route
| # | Phase | Statut |
|---|-------|--------|
| 1 | [Marketing (landing)](phases/01-marketing.md) | en cours |
| 2 | [Authentification (Clerk) : connexion, inscription, protection des routes (app)](phases/02-auth-clerk.md) | en cours : code et tests faits, parcours navigateur non vérifié |
| 3 | [Onboarding (5 étapes, données fictives puis réelles)](phases/03-onboarding.md) | à faire |
| 4 | [Coque de l'app + Radar (swipe, sélection, fiche) sur données fictives](phases/04-app-radar.md) | à faire |
| 5 | [Profil, CV, paramètres, envoi de candidature (UI)](phases/05-profil-cv-envoi.md) | à faire |
| 6 | [Base de données (Neon + Drizzle), schéma, persistance](phases/06-base-de-donnees.md) | en cours : schéma et migration `0000` faits et prouvés (voir Phase 2) ; persistance par écran à faire en phases 3 à 5 |
| 7 | [Pipeline de données (Inngest) : entreprises, site web, décideur](phases/07-pipeline.md) | à faire |
| 8 | [Envoi des emails (domaine, SPF/DKIM, désinscription, liste de suppression)](phases/08-emails.md) | à faire |
| 9 | [Juridique et RGPD : textes, registre, durées de conservation, suppression de compte](phases/09-juridique-rgpd.md) | à faire |
| 10 | [Observabilité et lancement (Sentry, PostHog, tests, déploiement)](phases/10-observabilite-lancement.md) | à faire |

Statuts possibles : à faire · en cours · bloqué · terminé.

## Fichiers transversaux
- [Décisions d'architecture](decisions.md)
- [Points juridiques et éthiques](juridique.md)
- [À faire de mon côté](a-faire-de-mon-cote.md)
- [Schéma de la base](schema-db.md) (tables, migrations, stockage du CV)
- [Dépendances et services](dependances.md)

## Comment tenir ce journal
- En fin de session : mettre à jour le fichier de la **phase en cours** (nouvelle entrée de session en haut, critères cochés avec preuve), **cet index** (résumé et tableau), et **seulement** les fichiers transversaux modifiés.
- Un fichier de plus de 300 lignes environ est découpé : les sessions anciennes partent dans une archive (`phases/NN-xxx-archive.md`).
- Ne jamais écrire de secret (clé, mot de passe, URL de connexion) dans le journal.
