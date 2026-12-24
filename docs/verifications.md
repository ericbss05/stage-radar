# Vérifications des points [À VÉRIFIER]

État au 2026-12-24. **Aucune API métier n'a été appelée** : les lignes « à confirmer » attendent que tu lances le script.
Les réponses brutes vont dans `.verifications/` (ignoré par git) ; anonymise-les avant d'en faire des fixtures.

| Point | Ce que dit la documentation publique | Statut | Commande |
|---|---|---|---|
| Code de dépassement La bonne alternance | OpenAPI publique : **429** (419 absent) ; `retry-after` sur 429 seulement | lu dans la doc, à confirmer | `node scripts/engine/verify.mjs lba --live` |
| En-têtes `x-ratelimit-*` | `x-ratelimit-limit`, `-remaining`, `-reset` (**secondes** avant remise à zéro) | lu dans la doc, à confirmer | même commande |
| Joker `21*` sur le code commune | Le joker `92*` est montré par l'INSEE sur la catégorie juridique ; rien trouvé sur le code commune | **non vérifié** | `node scripts/engine/verify.mjs sirene --live` |
| Code 1000 = entrepreneur individuel | Non relu | **non vérifié** (filtré aussi après réception) | même commande |
| Pagination profonde La Bonne Boîte (page 101) | Rien trouvé | **non vérifié** | `node scripts/engine/verify.mjs lbb-page --live` |
| Jeton OAuth La Bonne Boîte | Sources **tierces** seulement : `entreprise.francetravail.fr/connexion/oauth2/access_token?realm=/partenaire`, portée `api_labonneboitev2 search office` | **non vérifié** | `node scripts/engine/verify.mjs lbb-token --live` |

Le script Sirene lance 8 requêtes au plus ; celui de La bonne alternance envoie jusqu'à 70 appels pour provoquer le refus.

Ce que le code fait en attendant : 419 et 429 sont traités pareil ; une page La Bonne Boîte refusée fait échouer l'unité sans
toucher aux résultats déjà lus.

## Autres hypothèses à confirmer (découvertes en construisant)

| Hypothèse | Risque si fausse | Où |
|---|---|---|
| Nom du tableau de résultats La Bonne Boîte = `items` | toutes les unités LBB échouent | `lib/engine/sources/lbb.ts` |
| Bascule NAF 2025 de l'API Sirene le **2027-01-05** (INSEE : « début janvier », date non fixée) | requêtes vides (réessayées après 1 jour) ou refusées ; surcharger `SIRENE_NAF25_SWITCH_DATE` | `lib/engine/config.ts` |
| Avant bascule : `activitePrincipaleNAF25Etablissement` interrogeable hors `periode()` | aucune entreprise Sirene | script `sirene` |
| `siret:a OR siret:b` en un appel (vérification par lots de 100) | les entreprises LBA/LBB restent invisibles | script `sirene` (`sirene-lot-or`) |
| Format des réponses Firecrawl v2 et Places | enrichissement en échec | fixtures synthétiques |
| gpt-oss-20b respecte le schéma chez DeepInfra | fiches en statut `failed` après 2 essais | essai sur 30 sites |

## Encore ouverts, sans test possible ici

Conditions d'usage de La Bonne Boîte ; statut d'une URL Google vérifiée par nos soins ; politique de conservation de
DeepInfra ; comportement de Firecrawl face à robots.txt (contrôlé par nous de toute façon) ; prix Inngest et Firecrawl.

## Sources lues le 2026-12-24

- https://api.apprentissage.beta.gouv.fr/api/documentation/json
- https://www.insee.fr/fr/information/9019311 (NAF 2025 dans Sirene)
- https://www.insee.fr/fr/information/8617910 (table de correspondance)
- https://www.data.gouv.fr/datasets/repertoire-operationnel-des-metiers-et-des-emplois-rome
- https://docs.firecrawl.dev/api-reference/endpoint/scrape et /search
