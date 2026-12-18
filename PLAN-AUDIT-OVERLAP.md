# Plan directeur d'audit et d'évolution d'Overlap

**État : phase d'audit et de documentation — aucune modification applicative, SQL, collecte, donnée ou configuration n'est autorisée sans demande explicite de l'utilisateur.**
**Dernière mise à jour : 17 décembre 2026 (ligne OPT ; le reste date du 2 décembre).**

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
| **0.8** | **Priorisation des chantiers, dépendances, critères d'acceptation et plan de migration** | **Terminé : feuille de route priorisée, portes de validation et retours arrière documentés ; aucune implémentation autorisée** |
| **A0** | **Vérification du collecteur actif, des appels cleanup, de pg_cron, de la rétention et des statuts** | **Terminé : preuves production et sources GitHub ; hôte exact du collecteur non identifié ; incohérence confirmée entre rétention source 1 j et récupération 7 j** |
| **B0** | **Vérification des calculs métier, des fonctions SQL en production et de la parité des exports** | **Terminé en audit statique : Net Reach, HLL, chevauchement, rythme, fidélité, raids et exports examinés ; écart de classement de fidélité dans le rapport mensuel et dérives SQL documentés ; tests et exports réels non exécutés** |
| **C0** | **Baseline visuelle et préparation des prototypes en mode démo** | **Captures de référence faites le 02/12 (105 PNG en démo, 5 tailles, pleines pages et états ; 99 relus) ; anomalies listées ; grille de validation, tests clavier/contraste/performance et prototypes pas encore faits** |
| **C1** | **Outillage UI/UX Pro Max et pipeline Blender → assets 3D web** | **Préparé et documenté ; inventaire des sources Blender, expérimentation du skill et prototypes pilotes à réaliser avant toute intégration** |
| **C2** | **Gouvernance des agents, skills, MCP, hooks et outils IA** | **Clos le 04/12 : arbitrages rendus, Spline et React Three Fiber retirés, Playwright fixé, Supabase inventorié ; audit des réglages locaux et des effets des commandes écarté pour l'instant** |
| **C3** | **Sélection des expertises métier Overlap, Data Engineer et sécurité Supabase** | **Évaluation terminée ; trois skills dans le dépôt et routés par l'orchestrateur depuis le 1/12 (C3.3 appliquée) ; tests runtime R1 à R10 exécutés le 02/12 : 9 OK dont 1 avec réserve (R6), 1 écart (R9), voir C3.2 §9** |
| **C3.2** | **Évaluation de l'orchestrateur, simulations des skills et compatibilité** | **Audit statique et simulations analytiques documentés ; couverture des 15 scénarios skills ; tests runtime R1 à R10 exécutés le 02/12 (§9 du dossier) ; routage ajouté par C3.3 le 01/12** |
| **OPT** | **Transition « Playful Intelligence » : état de référence, inventaire, nettoyage documentaire, intégration de l'OADS, orchestrateur, compétences, audit technique, Control Center, planification (OPT-00 à OPT-08)** | **Préparation en lecture seule faite le 17/12 : [DOSSIER-OPT-TRANSITION-PLAYFUL.md](DOSSIER-OPT-TRANSITION-PLAYFUL.md) ; aucune refonte ; arbitrages du 17/12 (D17-5 à D17-8) ; PR #248 fusionnée ; clôture de T0 et T1 le 17/12 (D17-9 à D17-12, annexe C du dossier) ; OADS v1.0 reçu et recevable sous réserves le 18/12, porte G1 franchie (D17-14) ; OPT-T3 (bascule documentaire, `design/oads/`) fait (PR #252) ; aucun lot visuel autorisé** |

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

## Dossier A0 — Vérification production du collecteur et de la rétention

Livrable : [DOSSIER-A0-VERIFICATION-COLLECTEUR-RETENTION.md](DOSSIER-A0-VERIFICATION-COLLECTEUR-RETENTION.md).

L'audit en lecture seule du 30 novembre 2026 confirme un collecteur version 1.6.14 qui communique avec Supabase, trois jobs pg_cron actifs et des appels réels à `cleanup()` (882 appels à la signature cinq paramètres dans les statistiques cumulées). La rétention annoncée par le collecteur est : présences 1 j, minutes 7 j, événements 3 j, relevés 3 j. Les sources GitHub contiennent deux variantes distinctes du collecteur (racine et Docker), toutes deux en 1.6.14 ; le runtime/hôte réellement actif reste à identifier.

Point P0 confirmé : le job de récupération parcourt 7 jours alors que les présences ne sont conservées qu'un jour. Pour les 23–28 novembre, les présences sont absentes mais des rollups existent ; le code marque néanmoins matrices et HLL `source_missing`. Le HLL du 23 novembre est absent. La reconstruction ne peut pas être effectuée depuis les seules matrices. Aucun changement de code, SQL, donnée, configuration ou déploiement n'a été réalisé.

**A0 est terminé. Prochaine étape proposée : B0 (tests métier et parité des calculs/exports), toujours en lecture seule. Les arbitrages de rétention et toute correction de statut restent en attente d'une validation explicite.**

## Dossier B0 — Calculs métier et parité des exports

Livrable : [DOSSIER-B0-AUDIT-CALCULS-EXPORTS.md](DOSSIER-B0-AUDIT-CALCULS-EXPORTS.md).

L'audit statique confirme la séparation Net Reach exact / estimé HLL, la réutilisation des mêmes résultats de roster à l'écran/PDF/CSV, l'alignement des seuils du chevauchement et des alertes de rythme avec le rapport mensuel, ainsi que la cohérence du bilan de raids entre SQL et interface.

Écart P1 : le score de fidélité du chat est identique, mais le rapport mensuel classe les chaînes par quartiles du réseau entier alors que l'écran privilégie jusqu'à huit chaînes de taille proche lorsque suffisamment de pairs sont disponibles. La mention « quart haut/bas » peut donc différer pour le même score.

Dérives SQL : les définitions de `period_reach`, `build_daily_hll`, `channel_history`, `channel_stickiness`, `channels_rhythm` et `build_raid_bilan` sont identiques entre production et `schema.sql` après normalisation. `flows_by_day` et `run_daily_overlap_rollup` ont des corps différents ; les différences observées n'altèrent pas les formules métier principales sur des entrées valides. `recover_daily_processing` existe en production mais n'a pas été retrouvée dans les fichiers SQL versionnés examinés.

Aucun test automatisé ni export réel n'a été exécuté : aucun fichier de test ni script `test` n'a été repéré dans le dépôt. B0 est donc un audit statique, pas une certification par exécution. Aucun code, SQL, donnée, configuration ou déploiement n'a été modifié.

**B0 est terminé.** Avant tout alignement, l'utilisateur doit arbitrer la règle de comparaison de fidélité du rapport mensuel. Les dérives SQL et l'absence de tests appellent un chantier de traçabilité et de validation distinct, soumis à autorisation.

## Contexte déjà relevé (à revalider si un chantier en dépend)

- Le dashboard est une application React/TypeScript avec une forte dépendance à legacy.js et bridge.ts ; la migration React n'est pas autonome.
- La Carte est un module critique dont le moteur reste dans legacy.
- Le HTML standalone et la publication via build sont des invariants à préserver.
- Les audits précédents ont relevé des données brutes et dérivées conservées selon des durées différentes, et des états de traitement qui ne décrivent pas toujours la possibilité de reconstruction.
- Le collecteur cloud et certains comportements en production n'étaient pas complètement accessibles lors des audits d'archives ; ne pas présenter ces points comme certifiés.

## Instructions pour Claude

Au début d'un travail lié à Overlap, lire ce plan et les références pertinentes dans CLAUDE.md, SUIVI.md, app/CLAUDE.md, CALCULS.md, PRODUCT.md et DESIGN.md. Les dossiers 0.6, 0.7 et 0.8 sont consolidés. A0 et B0 sont terminés et documentés dans DOSSIER-A0-VERIFICATION-COLLECTEUR-RETENTION.md et DOSSIER-B0-AUDIT-CALCULS-EXPORTS.md. C0 est partiellement réalisé et documenté dans DOSSIER-C0-BASELINE-VISUELLE-PROTOTYPES.md : la préparation statique est prête et les captures de référence en démo ont été faites le 02/12 (105 PNG, 99 relus) ; la validation visuelle, les tests d'accessibilité et les prototypes restent à faire. Les écarts B0 restent documentés et aucune correction n'est autorisée sans accord explicite. Ne pas corriger ni déployer sans accord explicite de l'utilisateur.

**Ce plan n'autorise aucun chantier de modification.** Les demandes explicites de l'utilisateur restent la condition préalable à toute action qui modifie le projet, les données, les réglages ou l'environnement.


## Dossier C0 — Baseline visuelle et préparation des prototypes

Livrable : [DOSSIER-C0-BASELINE-VISUELLE-PROTOTYPES.md](DOSSIER-C0-BASELINE-VISUELLE-PROTOTYPES.md).

La préparation statique a examiné la charte Y2K DREAMSCAPE, le shell React, les tokens CSS, le mode démo et l'Art Lab. Les prototypes prioritaires sont cadrés : Overview Mixed, Audiences Light Editorial et Carte Dark Cosmic, avec shell partagé et écran mobile dense. Les scénarios de démo et les viewports à capturer sont documentés.

**Captures de référence (02/12/2026)** : le 30/11, aucune capture n'avait pu être prise faute de navigateur local. Le 02/12, 105 captures ont été produites en mode démo (serveur de dev, sans Supabase) : `?demo`, `?demo=audiences` (avec `&byday=3`), `?demo=map` et `?demo&raidsbande=2` aux cinq tailles prévues ; channel, chat, clip, game, rosters et settings à 1440×900 et 390×844 ; pleines pages, bandeau raids, états de démo, sidebar et tiroir mobile. Elles sont rangées dans `captures-c0/` (avec un `INDEX.md`) du worktree `c0-captures` ; seuls `INDEX.md`, les maquettes (`captures-c0/propositions/`) et les décisions (`captures-c0/decisions/`) sont versionnés, pas les PNG de captures. Anomalies principales : en-tête qui se chevauche à 768 (Vue d'ensemble et Audiences), « Jour par jour » illisible à 390, contenu d'Audiences rogné à 390, pastille et sélecteur de période à 320, pastille de la Carte sur 3 lignes à 390. Le bandeau raids existe : il est sous la ligne de flottaison de la Vue d'ensemble. Détail dans le dossier C0 (§9).

Limites : 99 PNG relus sur 105 ; pas de pleine page pour chat, clip, game ni map ; aucun test clavier, lecteur d'écran, contraste mesuré ni performance n'a été exécuté ; les animations et le WebGL peuvent différer d'un vrai navigateur. **C0 reste ouvert** : validation visuelle (grille du §7) et prototypes Overview Mixed, Audiences Light Editorial et Carte Dark Cosmic encore à faire, puis validation explicite de l'utilisateur.

Aucun code, SQL, donnée, configuration, branche ou déploiement n'a été modifié.


## Dossier C1 — Outillage de conception UI/UX et pipeline d'assets 3D

Livrable : [DOSSIER-C1-OUTILLAGE-DESIGN-3D.md](DOSSIER-C1-OUTILLAGE-DESIGN-3D.md).

C1 prépare deux axes complémentaires : l'évaluation encadrée de UI UX Pro Max comme outil de recommandations/audit UX, et la réutilisation des prototypes Blender existants pour constituer une bibliothèque d'assets 3D cohérente avec Y2K DREAMSCAPE. Le README et le SKILL.md du dépôt UI UX Pro Max ont été consultés. Le skill est un outil d'aide : ses suggestions ne priment jamais sur DESIGN.md, PRODUCT.md, CALCULS.md, les règles de confidentialité ou les décisions de l'utilisateur.

Pour Blender, l'étape initiale est l'inventaire des sources .blend, scripts, textures et exports déjà réalisés. La piste d'intégration à évaluer est Blender → glTF/GLB optimisé → Three.js existant, avec comparaison à des rendus 2D statiques, fallback, reduced motion et budget de performance. Ce n'est pas encore une décision d'architecture.

C1 prépare l'inventaire, les expérimentations et 1 à 3 assets pilotes isolés. Aucune installation, génération persistée, modification d'asset ou de code, intégration en production ou déploiement n'a été effectué ni autorisé.

**C1 est ajouté à la feuille de route.** Il complète C0 et prépare les chantiers design system et bibliothèque d'assets sans les remplacer.


## Dossier C2 — Gouvernance des agents, skills et outils IA

Livrable : [DOSSIER-C2-GOUVERNANCE-AGENTS-SKILLS-OUTILS.md](DOSSIER-C2-GOUVERNANCE-AGENTS-SKILLS-OUTILS.md).

L'inventaire du dépôt versionné identifie un agent actif (orchestrateur), cinq skills actifs (audit, verifier, UI UX Pro Max, Three.js et React Three Fiber), deux serveurs MCP configurés (Playwright et Spline), deux hooks principaux, ainsi que Blender et Higgsfield comme outils externes documentés. Les agents et skills historiques sont archivés et ne sont pas considérés comme actifs. L'archive fournie ne contenait que le build HTML ; les réglages locaux non versionnés, la connexion réelle aux services distants et les sources Blender restent à vérifier.

Le dossier définit une matrice de routage, des règles de délégation, quatre niveaux d'autorisation, des garde-fous de confidentialité/coûts et des décisions proposées (conserver, conditionnel, veille, archivés). Points à examiner : mapping de modèles 5.5 potentiellement obsolète, Playwright configuré sur `@latest`, permissions locales non visibles et effets persistants/générateurs des commandes de skills.

**C2 est terminé pour l'inventaire et la proposition de gouvernance.** La validation de la matrice précède tout changement des agents, skills, MCP, hooks, permissions ou configurations. Aucun changement de code, configuration, permission, dépendance, donnée ou déploiement n'a été effectué.

**Mise à jour du 04/12 : C2 est clos** (arbitrages, retraits et ajouts : §12 du dossier). Les trois paragraphes ci-dessus décrivent l'état au 30/11.


## Dossier C3 — Sélection des expertises spécialisées Overlap

Livrable : [DOSSIER-C3-SELECTION-EXPERTISES-OVERLAP.md](DOSSIER-C3-SELECTION-EXPERTISES-OVERLAP.md).

L'évaluation recommande trois compétences appelées à la demande par l'orchestrateur, sans créer de nouveaux agents permanents :
- `overlap-domain-expert`, à créer en interne à partir de PRODUCT.md, CALCULS.md, SUIVI.md et des dossiers A0/B0 ;
- `overlap-data-engineer`, à créer en interne pour les flux Node/Twitch, PostgreSQL/Supabase, rollups, rétention, reprise et qualité des données ;
- `overlap-supabase-auditor`, à adapter depuis `regisandre/supabase-audit-skill` (MIT), avec mode strictement lecture seule.

Les skills Data Quality / Data Engineering de borghei ont été examinés comme références méthodologiques, mais leur stack générique (Airflow/dbt/Spark/CSV/JSON) correspond imparfaitement à Overlap et leur licence MIT + Commons Clause impose une restriction de revente. Le skill RLS de ekhorkov est conservé comme référence secondaire ; son workflow de génération de migrations et certaines règles génériques exigent une adaptation.

Aucun script tiers n'a été exécuté, aucun plugin ou skill installé, aucune configuration modifiée et aucun accès de production Supabase réalisé. La prochaine étape est la rédaction et la revue des trois skills proposés, toujours sans activation automatique.


### C3.1 — Proposition des skills spécialisés

Livrable : [DOSSIER-C3.1-PROPOSITION-SKILLS.md](DOSSIER-C3.1-PROPOSITION-SKILLS.md).

Trois fichiers de skills ont été proposés dans `.claude/skills/` : `overlap-domain-expert`, `overlap-data-engineer` et `overlap-supabase-auditor`. Le dossier C3.1 définit des scénarios de validation métier, data et sécurité ainsi que les frontières de permission. Ces fichiers restent inactifs tant que le routage de l'orchestrateur n'est pas approuvé et modifié séparément.

Aucune installation locale, activation, modification de routage, exécution de script, accès production ou changement applicatif n'a été effectué.


### C3.2 — Évaluation de l'orchestrateur et des skills

Livrable : [DOSSIER-C3.2-EVALUATION-ORCHESTRATEUR-SKILLS.md](DOSSIER-C3.2-EVALUATION-ORCHESTRATEUR-SKILLS.md).

L'audit statique de `.claude/agents/orchestrateur.md` relève une base robuste (protocole de démarrage, routage, worktrees, délégation, garde-fous et vérification), mais identifie des améliorations P1 : routage des trois skills C3.1 absent, décomposition des demandes composites peu formalisée, contrôle des preuves des sous-agents à renforcer et permissions dispersées. Huit scénarios OR ont été évalués analytiquement : 3 conformes, 5 partiels.

Les 15 scénarios C3.1 (5 métier, 5 data, 5 sécurité) sont couverts au niveau statique. La compatibilité de gouvernance paraît bonne sur le papier, mais les skills ne sont pas routés par l'orchestrateur et leur chargement/comportement runtime reste non vérifié.

Les tests sont des simulations analytiques, **pas** des exécutions dans Claude Code. Aucun skill n'a été activé; aucun environnement local, code, SQL, donnée, config, branche, installation ou déploiement n'a été modifié.

**C3.2 : audit et simulation documentés. Prochaine étape proposée : C3.3, patch minimal de routage, de contrôle et de permissions à présenter pour validation, sans application. Les tests runtime restent distincts et nécessitent un environnement isolé.**


### C3.3 — Proposition d'optimisation minimale de l'orchestrateur

Livrable : [DOSSIER-C3.3-PROPOSITION-OPTIMISATION-ORCHESTRATEUR.md](DOSSIER-C3.3-PROPOSITION-OPTIMISATION-ORCHESTRATEUR.md).

La proposition de patch ciblée sur `.claude/agents/orchestrateur.md` couvre le routage à la demande des trois skills C3.1, la décomposition des tâches composites, le contrôle proportionné des sous-agents, une synthèse des permissions et des statuts de preuve. Elle conserve les responsabilités, restrictions et outils existants; aucun agent, hook, MCP, plugin ou dépendance supplémentaire n'est proposé.

**Le patch est appliqué depuis le 1/12 (accord de l'utilisateur), avec cinq corrections décrites au §5 du dossier C3.3.** Les skills `overlap-*` sont routés par l'orchestrateur. Les tests runtime R1 à R10 ont été exécutés le 02/12 en sessions isolées (résultats : [DOSSIER-C3.2](DOSSIER-C3.2-EVALUATION-ORCHESTRATEUR-SKILLS.md) §9) : le routage vers les trois skills est observé, avec un écart sur R9 (modification et suppression sans confirmation sur une demande de périmètre ambigu), corrigé par un durcissement de l'orchestrateur et retesté le 02/12 (R9 et R9bis s'arrêtent pour confirmation) ; les rapports sont des auto-déclarations, recoupées seulement pour R7 et l'isolation de R9.


## Pack de reprise de session Claude Code

Livrable : [PACK-REPRISE-CLAUDE.md](PACK-REPRISE-CLAUDE.md).

Ce guide documentaire organise la reprise : ordre de lecture, état historique à revalider, contrôles Git/local en lecture seule, porte d'approbation C3.3, tests isolés éventuels, arbitrages connus et format de rapport. Il ne vaut aucune autorisation de modification. Il a été ajouté pour faciliter la reprise lors de la prochaine session Claude Code.
