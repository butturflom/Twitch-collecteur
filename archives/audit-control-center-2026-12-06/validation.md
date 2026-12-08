# Validation utilisateur requise

Les documents de ce dossier constituent une proposition de travail, pas des décisions produit déjà acceptées.

## Validation reçue — 6 décembre 2026

L'utilisateur a validé explicitement les spécifications v0.1 ainsi que le stockage versionné et la synchronisation GitHub en lecture seule. La porte de construction est donc franchie pour le MVP indépendant control-center/. Cette validation ne vaut pas validation des tâches Overlap historiques ni des états Supabase.

## À valider avant la construction

1. **Périmètre** : première version indépendante et mono-utilisateur, en français, couvrant tableau de bord, registre, décisions/règles, preuves et validations.
2. **Règle d'état** : distinguer état d'exécution, validation technique et validation produit; un rapport documentaire est marqué « rapporté » sans preuve indépendante.
3. **Stockage** : proposition d'un dépôt dédié versionné, découplé du code Overlap et de Supabase. Confirmer ou choisir une autre persistance.
4. **Synchronisation** : lecture GitHub en première étape, sans écriture automatisée; définir dépôt/compte/branche et mode d'authentification avant construction.
5. **Registre** : accepter l'édition 0.1 comme base exhaustive provisoire du seul matériel consultable, avec tâches locales/inconnues explicitement non certifiées.

## À arbitrer pour fiabiliser le registre Overlap

- Contradiction chronologique D6–D9 et version 2.0.49/2.0.50 dans SUIVI.md.
- Verdict produit de D6 et contrôles sur vraies données/appareils listés dans SUIVI.md.
- Maintien de la carte des migrations; seuil lot C; données kind_* du 24–30/11.
- Confirmation propriétaire de la rétention réellement présente dans config.json.
- Définition du chantier S5, nommé dans le suivi mais non décrit dans les passages d'IDEES consultés.

## Porte de construction

**Aucune construction de l'application ne commence sur la seule base de ce dossier.** Après l'accord explicite de l'utilisateur sur les spécifications, le stockage et la synchronisation, la phase 5 pourra démarrer comme projet séparé, sans toucher à Overlap existant ni à Supabase sauf autorisation distincte.
