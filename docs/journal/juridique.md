# Points juridiques et éthiques

## Ouverts avant la phase 2
- Table `waitlist` : emails collectés avant le passage à WhatsApp. Conservation 12 mois et purge hebdomadaire en place (`/api/cron/purge`) ; à garder tant que la table n'est pas vide. Non vérifié : l'existence réelle de lignes en production.
- Pages légales : champs encore entre crochets dans `lib/legal.ts` (nom, SIREN, adresse…) ; textes à faire relire par un juriste avant ouverture publique.
- Vidéo de la landing : montre le logo de France Travail ; conditions d'usage non vérifiées (déjà noté dans le README). Alternative : retirer la scène ou utiliser une maquette neutre.
- Lien WhatsApp de contact en dur dans `lib/site.ts` (`WHATSAPP_CONTACT_URL`, un numéro de téléphone dans le code source public) : à déplacer en variable d'environnement ou à confirmer comme public.
- Prospection B2B par email (phases 7-8) : à instruire (base légale, opposition, source des adresses) ; préférer des sources officielles (API Insee/Sirene, API France Travail) au scraping.

## Ouverts depuis la phase 2
- **Base légale de la conservation des adresses de décideurs** : intérêt légitime (prospection B2B) à documenter avec un test de mise en balance ; vérifier la nature de l'adresse (nominative professionnelle ou générique) et la source (données publiques ou fournisseur). 30 jours non utilisée / 6 mois utilisée sans réponse : durées à valider.
- **Information des décideurs** : leur dire d'où vient leur adresse, qui les contacte et comment s'opposer, au plus tard au premier message (article 14 du RGPD) : lien d'opposition dans chaque envoi, alimentant `suppression_list` ; page publique dédiée à prévoir (phase 8/9).
- **Durée de conservation du CV d'origine** : non fixée ; proposition à instruire : suppression à la suppression du compte, ou après N mois d'inactivité, et avec retrait de l'autorisation « joindre le CV ». À écrire dans la politique de confidentialité.
- **Localisation** : base Neon en **eu-central-1 (Francfort)** (constaté). Clerk : région d'hébergement non vérifiée (probablement hors UE, sous-traitant américain) → vérifier le contrat, les clauses types, et l'indiquer dans la politique de confidentialité ; envisager l'impact sur le consentement.
- **Consentements** : textes versionnés à rédiger (`consents.text_version`) ; l'analyse du CV par l'IA suppose un sous-traitant d'IA à nommer et à encadrer.
- **Candidatures et contenu** : les messages envoyés (`applications.body`) sont des données personnelles de l'étudiant conservées ; durée à fixer.
- **Table `audit_events`** : conservée après la suppression du compte, sans donnée personnelle ; à mentionner et durée à fixer.
- **Table `waitlist`** : toujours 1 ligne ; à purger ou conserver selon la politique (voir points ouverts de la phase 1).
