# Fixtures : SYNTHÉTIQUES, pas des réponses enregistrées

Aucune API réelle n'a été appelée. Ces fichiers sont écrits à la main d'après :
- `sirene.json` : documentation Sirene 3.11 et page « NAF 2025 » de l'INSEE ;
- `lbb.json` : §3.2 du dossier (le nom du tableau `items` n'est pas confirmé) ;
- `lba.json` : schéma OpenAPI public de La bonne alternance ;
- `firecrawl.json`, `places.json` : documentations publiques.

Les entreprises, SIREN et domaines sont inventés. Ces tests prouvent que le code fait ce qu'on attend de
ces formats, PAS que les API répondent ainsi. Pour enregistrer de vraies réponses, sur demande explicite :
`scripts/engine/verify.ts` (voir docs/verifications.md), puis remplacer ces fichiers.
