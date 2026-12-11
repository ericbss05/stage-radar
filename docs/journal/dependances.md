# Dépendances ajoutées

| Paquet | Version | Licence | Raison | Fiabilité / poids |
|---|---|---|---|---|
| `zod` | 4.6.7 | MIT | validation serveur de chaque étape (mêmes schémas côté navigateur pour le confort) | très répandu, maintenu activement ; ~8 Mo installés, utilisé aussi dans le navigateur |
| `unpdf` | 3.0.0 | MIT | extraction du texte d'un PDF en mémoire (enveloppe de pdf.js pensée pour le serverless) | maintenu par l'écosystème UnJS ; ~2,5 Mo ; chargé à la demande, jamais côté navigateur |
| `mammoth` | 1.13.1 | BSD-2-Clause | extraction du texte brut d'un DOCX | ancien et stable ; ~2 Mo ; chargé à la demande |

Les tests importent aussi `jszip` (dépendance de `mammoth`, déjà installée) pour fabriquer des DOCX fictifs ; il n'est pas déclaré à part.
Aucune dépendance de production lourde ajoutée à l'interface (pas de Radix, pas de shadcn).
