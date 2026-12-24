# Journal · Moteur de recherche d'entreprises

Faits accomplis uniquement. Source : `docs/Stage-Radar-moteur-de-recherche-entreprises (1).docx`.

## 2026-12-24 · Étapes 1 à 9 (code et tests, sans appel réel)

**Code.** `lib/engine/` (spécification, grille H3, référentiels, sources, fusion, score, sélection, budget, enrichissement,
pipeline, Inngest), route `/api/inngest`, schéma `db/schema/engine.ts`, migration `0003_search_engine` (générée, **non
appliquée** à la base Neon). La fin de l'onboarding envoie `radar/created` si Inngest est configuré. L'export de compte
inclut le radar et les expositions.

**Écarts avec le dossier**
- `SearchSpec.zones[]` (1 à 3) au lieu de `center` + `radiusKm` ; champ `sectors` ajouté.
- `companies` (SIREN) conservée ; fiches par SIRET dans `establishments` ; `company_sites` étendue plutôt que `company_websites`.
- Sirene interrogée en NAF 2025, avec bascule de variable en janvier 2027 (l'exemple du dossier utilise un code NAF 2008).
- Site « found » uniquement si le SIREN est lu ; critère « Google à moins de 300 m » retiré (field mask sans position).
- Une exécution Inngest = un appel d'API (au lieu d'une étape par page de curseur) : le throttle borne le débit réel.
- Sélection : la limite par commune est relâchée si le quota du jour ne peut pas être atteint.
- Subdivision LBA faite quand la réserve baisse (§6.2), pas dès la première réponse (§6.1).
- `maxOutputTokens` 1600 au lieu de 900.
- Exclusion par SIREN dans les expositions (plus strict que par SIRET).

**Référentiels.** ROME : arborescence France Travail d'octobre 2026. NAF : correspondance INSEE rév. 2 → 2025.
Départements : contours Etalab 1000 m. Rattachements poste → ROME et secteur → NAF : choix produit à relire.

**Dépendances** (licences dans `dependances.md`) : `inngest` 4, `ai` 7, `@ai-sdk/deepinfra`, `h3-js`, `proj4`, `sharp`,
`aws4fetch` ; dev : `@electric-sql/pglite`, `@types/proj4`.
