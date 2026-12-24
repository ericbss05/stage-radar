# Dépendances ajoutées

| Paquet | Version | Licence | Raison | Fiabilité / poids |
|---|---|---|---|---|
| `zod` | 4.6.7 | MIT | validation serveur de chaque étape (mêmes schémas côté navigateur pour le confort) | très répandu, maintenu activement ; ~8 Mo installés, utilisé aussi dans le navigateur |
| `unpdf` | 3.0.0 | MIT | extraction du texte d'un PDF en mémoire (enveloppe de pdf.js pensée pour le serverless) | maintenu par l'écosystème UnJS ; ~2,5 Mo ; chargé à la demande, jamais côté navigateur |
| `mammoth` | 1.13.1 | BSD-2-Clause | extraction du texte brut d'un DOCX | ancien et stable ; ~2 Mo ; chargé à la demande |

Les tests importent aussi `jszip` (dépendance de `mammoth`, déjà installée) pour fabriquer des DOCX fictifs ; il n'est pas déclaré à part.
Aucune dépendance de production lourde ajoutée à l'interface (pas de Radix, pas de shadcn).

## Moteur de recherche (2026-12-24)

| Paquet | Version | Licence | Raison |
|---|---|---|---|
| `inngest` | 4.28.1 | Apache-2.0 | orchestration |
| `ai` | 7.1.20 | Apache-2.0 | sortie structurée (AI SDK) |
| `@ai-sdk/deepinfra` | 3.0.114 | Apache-2.0 | fournisseur gpt-oss-20b |
| `h3-js` | 4.5.0 | Apache-2.0 | grille hexagonale |
| `proj4` | 2.23.0 | MIT | Lambert 93 → WGS84 |
| `sharp` | 0.35.6 | Apache-2.0 | captures en WebP |
| `aws4fetch` | 1.0.20 | MIT | signature S3 pour R2 |
| `@electric-sql/pglite` | 0.6.4 | Apache-2.0 | Postgres en mémoire (tests) |
| `@types/proj4` | 2.5.6 | MIT | types |
