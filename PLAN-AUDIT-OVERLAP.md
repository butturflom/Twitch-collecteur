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
| **0.7** | **Audit UX et visuel page par page, risques et matrice thèmes/mobile** | **Prochaine étape ; audit et propositions uniquement, aucune refonte autorisée** |
| 0.8 | Priorisation des chantiers, dépendances, critères d'acceptation et plan de migration | À établir après les audits |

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

- Matrice pages × composants × thèmes (Dark Cosmic, Light Editorial, Mixed) × desktop/mobile.
- Cohérence, lisibilité, accessibilité, densité, navigation, états vide/chargement/erreur, performances et risques.
- S'appuyer sur DESIGN.md (direction artistique officielle Y2K DREAMSCAPE v1.0) et PLAN-REFONTE-V2.md.
- Produire constats, captures/états à examiner, problèmes hiérarchisés et propositions.
- **Aucune implémentation ni refonte sans validation explicite de l'utilisateur.**

## Dossier 0.8 — Plan de mise en œuvre

À partir des audits : regrouper les travaux en chantiers, préciser bénéfice, risque, dépendances, effort, critères d'acceptation, stratégie de retour arrière et vérifications. Séparer fiabilité/analyses, collecteur/Supabase, architecture React/legacy, Carte, expérience visuelle et distribution. Prioriser les risques de données et de fiabilité avant les travaux cosmétiques.

## Contexte déjà relevé (à revalider si un chantier en dépend)

- Le dashboard est une application React/TypeScript avec une forte dépendance à legacy.js et bridge.ts ; la migration React n'est pas autonome.
- La Carte est un module critique dont le moteur reste dans legacy.
- Le HTML standalone et la publication via build sont des invariants à préserver.
- Les audits précédents ont relevé des données brutes et dérivées conservées selon des durées différentes, et des états de traitement qui ne décrivent pas toujours la possibilité de reconstruction.
- Le collecteur cloud et certains comportements en production n'étaient pas complètement accessibles lors des audits d'archives ; ne pas présenter ces points comme certifiés.

## Instructions pour Claude

Au début d'un travail lié à Overlap, lire ce plan et les références pertinentes dans CLAUDE.md, SUIVI.md, app/CLAUDE.md, CALCULS.md, PRODUCT.md et DESIGN.md. Le dossier 0.6 est consolidé ; reprendre le dossier 0.7 en premier, sauf nouvelle priorité explicitement donnée par l'utilisateur.

**Ce plan n'autorise aucun chantier de modification.** Les demandes explicites de l'utilisateur restent la condition préalable à toute action qui modifie le projet, les données, les réglages ou l'environnement.
