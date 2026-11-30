# Plan directeur d'audit et d'évolution d'Overlap

**État : phase d'audit et de documentation — aucune modification applicative, SQL, collecte, donnée ou configuration n'est autorisée sans demande explicite de l'utilisateur.**
**Dernière mise à jour : 30 novembre 2026.**

Ce document est le fil conducteur pour Claude Code et les agents qui travaillent sur Overlap. Il complète sans remplacer SUIVI.md (état opérationnel), PLAN-REFONTE-V2.md (refonte UI), PRODUCT.md, DESIGN.md et CALCULS.md.

## Principes obligatoires

1. **Préserver** : ne supprimer ni fonctionnalité, calcul, donnée, API, table, flux ou capacité sans inventaire et accord explicite.
2. **Comprendre avant d'agir** : auditer les dépendances, sources, limites, risques et tests avant tout chantier.
3. **Séparer audit et exécution** : les audits sont en lecture seule. Ne pas modifier le code, la base, les données, les réglages, les branches ni déployer sans autorisation explicite.
4. **Progressivité** : prévoir des changements ciblés, réversibles, avec validation et tests.
5. **Traçabilité** : maintenir ce plan et les documents de référence à jour après validation ou travail autorisé, en indiquant clairement ce qui est constaté, déduit ou encore inconnu.
6. **Ne pas confondre** une présence de résultats dérivés avec la disponibilité des sources permettant de les reconstruire.

## Dossiers

| Dossier | Sujet | État |
|---|---|---|
| 0.2 | Audit sécurité, fonctions SQL exposées et droits Supabase | Antécédents : contrôles et corrections de sécurité déjà réalisés dans les sessions précédentes ; reprendre les preuves actuelles avant d'affirmer un état |
| 0.3 | Collecteur et flux de données | Audité partiellement. Le code du collecteur cloud n'était pas inclus dans les archives inspectées ; les flux du tableau de bord et SQL ont été documentés |
| 0.4 | Rétention, données brutes/dérivées et fiabilité des analyses | Audité. Incertitudes documentées concernant l'appel effectif de cleanup et certaines journées en source_missing |
| 0.5 | Cartographie fonctionnelle et architecture de l'application | Terminé : pages, modules, héritage, bridge, build, distribution et dépendances identifiés |
| **0.6** | **Inventaire détaillé des fonctionnalités, données, calculs et tests** | **Consolidé sur les sources versionnées ; certification SQL production et exports partielle** |
| **0.7** | **Audit UX et visuel page par page, risques et matrice thèmes/mobile** | **Terminé : audit statique documenté ; rendu multi-écrans et accessibilité réelle restent à vérifier par captures/tests** |
| **0.8** | **Priorisation des chantiers, dépendances, critères d'acceptation et plan de migration** | **Terminé : feuille de route priorisée, portes de validation et retours arrière documentés ; aucune implémentation autorisée** |\n| **A0** | **Vérification du collecteur actif, des appels cleanup, de pg_cron, de la rétention et des statuts** | **Terminé : preuves production et sources GitHub ; hôte exact du collecteur non identifié ; incohérence confirmée entre rétention source 1 j et récupération 7 j** |

## Dossier 0.6 — Inventaire détaillé

Livrable : [DOSSIER-0.6-INVENTAIRE-FONCTIONNEL.md](DOSSIER-0.6-INVENTAIRE-FONCTIONNEL.md).

La référence métier détaillée reste CALCULS.md. Le dossier 0.6 consolide la carte fonctionnelle, les règles structurantes, les dépendances, les risques et les scénarios de tests. Les fonctions SQL en production, les exports et certains modes restent à certifier.

Points de vigilance :
- distinguer viewers Twitch et viewers actifs (personnes ayant écrit) ;
- préserver la différence entre Net Reach exact et estimé HLL ;
- préserver le caractère directionnel de la matrice instantanée ;
- distinguer switches message par message et estimations historiques ;
- préserver les définitions de fidélité et de déduplication des raids ;
- ne pas confondre rollup conservé et sources permettant de reconstruire ce rollup.

## Dossier 0.7 — Audit UX et visuel

Livrable : [DOSSIER-0.7-AUDIT-UX-VISUEL.md](DOSSIER-0.7-AUDIT-UX-VISUEL.md).

Audit statique du code versionné et des documents de référence. L'écart principal identifié est que Y2K DREAMSCAPE est documenté et prototypé dans Art Lab, mais que l'application de production reste largement sur son ancien thème sombre ; Light Editorial et Mixed ne sont pas encore des thèmes opérationnels par page. Le dossier contient la matrice des pages et thèmes cibles, les points forts, risques priorisés, prototypes à présenter et plan de vérification responsive/accessibilité.

Limite importante : les captures multi-écrans, tests clavier/lecteur d'écran et mesures de performance n'ont pas été exécutés. Ils restent à faire sur le mode démo avant toute généralisation.

**Aucune implémentation ni refonte sans validation explicite de l'utilisateur.**

## Dossier 0.8 — Plan de mise en œuvre

Livrable : [DOSSIER-0.8-PLAN-MISE-EN-OEUVRE.md](DOSSIER-0.8-PLAN-MISE-EN-OEUVRE.md).

Le plan ordonne les chantiers : A vérification production/collecte/rétention, B tests métier et parité des exports, C baseline visuelle et prototypes, D design system, E refonte page par page, F Carte, G découplage React/legacy, H distribution/observabilité, I multi-utilisateur hors périmètre. Chaque lot dispose de dépendances, critères de sortie, risques et stratégie de retour. Des portes G0 à G6 imposent des validations progressives ; aucune porte ne vaut autorisation globale.

**Première séquence recommandée : A0 en lecture seule**, puis B0 (tests et vérification des calculs), puis C0 (captures et prototypes à valider). Aucun code, SQL, donnée, configuration, branche ou déploiement n'a été modifié.

## Dossier A0 — Vérification production du collecteur et de la rétention\n\nLivrable : [DOSSIER-A0-VERIFICATION-COLLECTEUR-RETENTION.md](DOSSIER-A0-VERIFICATION-COLLECTEUR-RETENTION.md).\n\nL'audit en lecture seule du 30 novembre 2026 confirme un collecteur version 1.6.14 qui communique avec Supabase, trois jobs pg_cron actifs et des appels réels à \\`cleanup()\\` (882 appels à la signature cinq paramètres dans les statistiques cumulées). La rétention annoncée par le collecteur est : présences 1 j, minutes 7 j, événements 3 j, relevés 3 j. Les sources GitHub contiennent deux variantes distinctes du collecteur (racine et Docker), toutes deux en 1.6.14 ; le runtime/hôte réellement actif reste à identifier.\n\nPoint P0 confirmé : le job de récupération parcourt 7 jours alors que les présences ne sont conservées qu'un jour. Pour les 23–28 novembre, les présences sont absentes mais des rollups existent ; le code marque néanmoins matrices et HLL \\`source_missing\\`. Le HLL du 23 novembre est absent. La reconstruction ne peut pas être effectuée depuis les seules matrices. Aucun changement de code, SQL, donnée, configuration ou déploiement n'a été réalisé.\n\n**A0 est terminé. Prochaine étape proposée : B0 (tests métier et parité des calculs/exports), toujours en lecture seule. Les arbitrages de rétention et toute correction de statut restent en attente d'une validation explicite.**\n\n## Contexte déjà relevé (à revalider si un chantier en dépend)

- Le dashboard est une application React/TypeScript avec une forte dépendance à legacy.js et bridge.ts ; la migration React n'est pas autonome.
- La Carte est un module critique dont le moteur reste dans legacy.
- Le HTML standalone et la publication via build sont des invariants à préserver.
- Les audits précédents ont relevé des données brutes et dérivées conservées selon des durées différentes, et des états de traitement qui ne décrivent pas toujours la possibilité de reconstruction.
- Le collecteur cloud et certains comportements en production n'étaient pas complètement accessibles lors des audits d'archives ; ne pas présenter ces points comme certifiés.

## Instructions pour Claude

Au début d'un travail lié à Overlap, lire ce plan et les références pertinentes dans CLAUDE.md, SUIVI.md, app/CLAUDE.md, CALCULS.md, PRODUCT.md et DESIGN.md. Les dossiers 0.6, 0.7 et 0.8 sont consolidés. A0 est terminé et documenté dans DOSSIER-A0-VERIFICATION-COLLECTEUR-RETENTION.md. La prochaine action proposée est B0 : vérification en lecture seule des calculs métier, des fonctions SQL de production et de la parité des exports. Ne pas corriger ni déployer sans accord explicite de l'utilisateur.

**Ce plan n'autorise aucun chantier de modification.** Les demandes explicites de l'utilisateur restent la condition préalable à toute action qui modifie le projet, les données, les réglages ou l'environnement.
