# Overlap Control Center — spécifications

> **Note du 09/12/2026.** Spécification validée par l'utilisateur le 06/12/2026. Depuis la décision D5 du 08/12 (`SUIVI.md` §4), l'outil vit dans le dépôt Overlap, dans `control-center/`, comme **vue dérivée** de `SUIVI.md` et `IDEES.md` : le « dépôt dédié » de la §7 est remplacé, et l'application se lance en local par `lancer-control-center.bat` (voir `README.md`). Le reste du texte est conservé tel que validé.

Version 0.1 — 6 décembre 2026 — **à valider avant construction**

## 1. Objectif

Fournir au propriétaire une vue fiable et transmissible de l'état réel d'Overlap : chantiers, tâches, décisions, règles, responsabilités, dépendances, preuves, validations et inconnues. L'application doit éviter qu'un agent confonde une modification de code avec une validation technique ou un accord produit.

## 2. Utilisateurs et périmètre

- Première version mono-utilisateur pour le propriétaire du projet.
- Claude Code et les agents peuvent lire le référentiel et proposer des changements traçables. Toute écriture automatisée, fusion, déploiement ou action Supabase demeure hors périmètre tant que les permissions et le mode de synchronisation ne sont pas approuvés.
- Application indépendante de l'application Overlap. Pas de modification de son code, schéma Supabase, données, collecte Twitch ou déploiement pendant la phase d'audit.
- GitHub fournit les preuves pour le code et l'historique versionné. Control Center organise le registre et les validations. Il ne prétend pas voir l'état local Claude Code ou non poussé.

## 3. Modèle de données proposé

| Objet | Champs minimaux |
|---|---|
| Chantier | ID stable, titre, objectif, statut agrégé prudent, priorité, responsable, dates, source, dépendances, critères d'acceptation |
| Tâche | ID stable, chantier parent, description, statut, responsable, priorité, dépendances, critères, preuves, date de mise à jour |
| Décision | ID, question, options, état proposée/validée/remplacée, décideur, date, preuve/source, décision remplacée |
| Référence/règle | ID, portée, règle, source canonique, date d'effet, statut active/à confirmer/obsolète, remplace |
| Preuve | URI/chemin, type commit/PR/fichier/test/capture/vérification, horodatage, auteur, périmètre, limites |
| Validation | ID de tâche/chantier, type technique/produit, résultat, valideur, date, preuve, réserves |
| Incertitude/contradiction | ID, énoncé, sources en conflit, risque, responsable de résolution, état |

Les IDs ne sont jamais réutilisés. Les états agrégés ne remplacent pas les états individuels. Historique append-only recommandé pour changements de statut, décisions et validation.

## 4. Statuts et preuves

Statuts d'exécution proposés : à définir, à faire, en cours, en revue, bloqué, abandonné, terminé techniquement. La validation produit est un champ séparé : non demandée, en attente, validée, validée sous conditions, refusée.

Une tâche n'est « terminée techniquement » qu'avec un critère d'acceptation et une preuve. Elle n'est « validée produit » qu'avec une action explicite du propriétaire, datée et reliée à la preuve. « Abandonné » requiert une décision sourcée. Les états issus d'un document sont marqués « rapporté » tant qu'ils ne sont pas recoupés.

## 5. Écrans

1. **Vue générale** : chantiers actifs, blocages, contradictions, validations attendues, échéances documentées avec date de source.
2. **Registre** : tableau filtrable par chantier, statut, responsable, priorité, validation, source; vue détails et dépendances.
3. **Décisions et règles** : décisions actives/remplacées, hiérarchie des sources, décisions à arbitrer.
4. **Références** : design, produit, agents et procédures sous forme de liens vers l'original, sans copier leur rôle d'autorité.
5. **Preuves et validation** : commits, PR, documents, captures et action explicite de validation séparée.
6. **Synchronisation** : date du dernier import GitHub, SHA de référence, différences et erreurs; lecture seule par défaut.

## 6. Parcours des agents

Avant le travail : charger l'ID, critères, dépendances et références canoniques. Pendant : rester dans le périmètre et signaler conflit/inconnue. Après : proposer statut, résumé et preuves; aucune approbation produit implicite. L'application doit conserver la proposition et laisser l'utilisateur confirmer les validations produit.

## 7. Spécifications techniques proposées

- Application web indépendante, déployée séparément de Overlap; interface française.
- Source de vérité versionnée en fichiers structurés dans un dépôt dédié (JSON/YAML/Markdown à choisir), export CSV; pas de dépendance à Supabase Overlap.
- Connecteur GitHub en lecture seule pour métadonnées et liens de preuve au MVP; cache daté avec SHA, rafraîchissement explicite et indication des erreurs.
- Édition protégée par historique de changements et confirmations; aucune écriture directe GitHub avant approbation dédiée.
- Authentification d'hébergement à définir avant déploiement. Secrets jamais stockés dans le navigateur ou dans le dépôt.
- Modèle de validation auditable; sauvegarde/export complet avant chaque migration de format.
- Mobile utilisable pour consulter et approuver; édition détaillée optimisée ordinateur.

Le choix de framework, hébergement, identité, stratégie de synchronisation et politique de conflits reste à valider. Le workspace actuel ne contient pas de checkout applicatif local : il ne faut pas supposer que l'application doit vivre dans le dépôt Overlap.

## 8. Critères d'acceptation proposés

- Toute tâche possède ID, statut prudent, responsable ou « à attribuer », dépendances, preuve/source et état de validation produit.
- Le tableau de bord distingue livré selon document, vérifié techniquement et validé par l'utilisateur.
- Une contradiction ou inconnue visible ne disparaît pas lors d'un import.
- Les changements et approbations sont datés et exportables.
- L'import GitHub montre le dépôt, branche et SHA inspectés; les états non poussés sont explicitement hors visibilité.
- L'export permet de reconstruire les données du registre sans perte.
- Aucun accès/écriture au Supabase Overlap ni changement au code Overlap requis au fonctionnement du MVP.

## 9. Décisions demandées

Voir validation.md. La construction reste suspendue jusqu'à validation explicite de cette spécification et du mode de persistance/synchronisation.
