# Juridique et RGPD · phase 3

## API de géocodage (Base Adresse Nationale, via la Géoplateforme)
- Appel : `https://data.geopf.fr/geocodage/search`, sans clé, depuis notre serveur (l'IP de l'étudiant n'est pas transmise). Seule la saisie « ville ou code postal » part vers l'API.
- **Vérifié (2026-12-11)** : la page de documentation de l'API (adresse.data.gouv.fr/api-doc/adresse) indique une limite d'usage de 50 appels par IP et par seconde, et que le service est ouvert sans authentification. Notre usage (quelques appels par étudiant, limités à 40 par minute) est très en dessous.
- **Non vérifié** : le texte exact de la licence des données (réutilisation, mention de source) et les conditions générales d'utilisation de la Géoplateforme : la page des CGU n'a pas pu être lue de façon exploitable. À lire avant l'ouverture publique ; ajouter la mention de source si elle est exigée.

## Données collectées par l'onboarding
- Consentements (cgu, profil, newsletter_beta, cv_analysis) : type, décision, version du texte (`LEGAL_VERSION`), horodatage. Pas d'IP.
- Profil : type, durée, date de début, postes, commune, code postal, centre arrondi à 2 décimales (~1 km), rayon, secteurs.
- CV : fichier jamais conservé ; seules les caractéristiques extraites (compétences, outils, domaines, langues, études, expériences résumées sans employeur) sont gardées.

## À faire relire
- Les textes CGU et confidentialité de l'onboarding sont des **brouillons** (`0.2-brouillon`).
- La page publique `/politique-de-confidentialite` ne mentionne pas encore l'analyse du CV, le code postal ni la localisation approximative : à aligner avec la phase 3.
- Analyse automatisée d'un CV : vérifier base légale (consentement distinct, retirable), information claire, et absence de décision automatisée produisant un effet juridique.
- Durée de conservation des caractéristiques du CV et du profil : actuellement `RETENTION_MONTHS` pour la liste d'attente seulement ; aucune purge d'inactivité des comptes n'est encore codée.
- Retrait d'un consentement : aucune interface avant la phase 5 ; l'historique sait le stocker.
