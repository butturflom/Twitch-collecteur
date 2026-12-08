# Réconciliation documentaire

Édition 0.1 — 6 décembre 2026

## Périmètre et méthode

- Archive reçue : sources/twitch-overlap.zip, ouverte en lecture seule. Contient un unique membre, twitch-overlap.html (1 869 661 octets décompressés), titre « Overlap — Analyse d'audience ». C'est une version compilée, pas le code source ni le dossier de pilotage.
- GitHub : dépôt public butturflom/Twitch-collecteur, branche par défaut main. Les fichiers ci-dessous ont été consultés par chemin sur main; cela ne fige pas le dépôt pour toujours.
- Arbre GitHub : l'API GitHub a renvoyé un arbre récursif complet de 844 entrées (truncated=false), arbre SHA 11805ef5e2832cf3d102c5e45ff3fa08f25d203e. Répartition : racine 41 fichiers/7 dossiers; .claude 60/14; app 189/39; archives 418/44; captures-c0 14/3; collecteur 6 fichiers; docs 1; scripts 7/1. Les archives sont inventoriées au niveau de l'arbre, mais pas toutes relues en détail.
- Conversation « Piloter le projet Overlap » relue : elle confirme le choix « application indépendante », les cinq étapes et la règle d'attendre l'accord explicite avant construction.

## Faits vérifiés dans les sources consultées

| ID | Fait constaté | Source / preuve | Portée |
|---|---|---|---|
| F-01 | Le dépôt cible existe, est public et sa branche par défaut est main. | Métadonnées GitHub butturflom/Twitch-collecteur; 6/12/2026. | État observé à cette date. |
| F-02 | Le ZIP ne fournit qu'un HTML compilé de tableau de bord. | Liste ZIP et lecture de titre; sources/twitch-overlap.zip. | Ne permet pas d'auditer le code source. |
| F-03 | CLAUDE.md ordonne les sources : décision utilisateur, produit/design, règles générales, procédures, copies. SUIVI.md est le suivi daté; DESIGN.md et PRODUCT.md sont les références respectives. | CLAUDE.md, SHA d81142850d6a3f48bdcc5903e098e4c80d207c1, 6/12. | Règle de hiérarchie observée. |
| F-04 | L'architecture documentée sépare collecteur Node, Supabase et tableau de bord React empaqueté en HTML unique; une ancienne couche legacy conserve notamment accès aux données, calculs et moteur de Carte. | CLAUDE.md et app/CLAUDE.md, SHA 55c15f1e5b031b6c016c175f1a3f9af2c9a62233. | Documentation, non vérifiée par exécution. |
| F-05 | Le suivi annonce tableau de bord 2.0.50, collecteur 1.6.14, campagne D0–D9 livrée et D7–D9 validés sur prototypes puis intégrés au 06/12. | SUIVI.md, SHA 94aebd995c27e255b9eedb00fdedefee511b9974; reprise §0. | Affirmation documentaire uniquement. |
| F-06 | PLAN-AUDIT-OVERLAP.md décrit 0.2–0.8, A0/B0, C0–C3.3 avec des états détaillés; plusieurs audits sont partiels, statiques ou limités. | PLAN-AUDIT-OVERLAP.md sur main. | Voir limites explicites du plan. |
| F-07 | Le plan V2 précise une implémentation par lots réversibles, avec validation utilisateur entre chaque lot; la refonte ne doit pas changer fonctions ni données. | PLAN-REFONTE-V2.md, état 02/12. | Concerne la refonte Overlap, pas automatiquement Control Center. |
| F-08 | Le produit est aujourd'hui décrit mono-utilisateur; une orientation agences et streamers est indiquée, mais comptes/partage/vie privée restent à revoir avant d'ouvrir l'accès. | PRODUCT.md, section Users. | Fonctionnalités futures, non livrées par cette description. |
| F-09 | Le suivi du 05/12 dit OSOS écarté et maintient des validations sur vraies données, rétention config.json, et plusieurs analyses/lot à confirmer. | SUIVI.md §0, §6 bis; IDEES.md. | Statut des sources à la date de leur rédaction. |
| F-10 | Le registre des calculs reconnaît des périmètres non audités (exports PDF/CSV en général, graphiques d'historique, mode navigateur, panneau d'état). | CALCULS.md §1. | Ne pas transformer les formules documentées en certification globale. |

## Contradictions et écarts

| ID | Contradiction / écart | Sources | Traitement prudent |
|---|---|---|---|
| C-01 | SUIVI.md s'intitule état au 05/12 et sa reprise est « mise à jour le 05/12 », mais celle-ci rapporte des faits du 06/12. Dans le même bloc, « Demain (06/12) » demande encore le verdict D6 et présente D7 comme prochain lot, tandis qu'une ligne précédente annonce D7–D9 terminés/validés le 06/12. | SUIVI.md §0. | Les réalisations D7–D9 sont rapportées dans une section, mais la cohérence temporelle du suivi reste à corriger par le mainteneur; CC-002 reste à recouper. |
| C-02 | L'introduction de SUIVI.md décrit Y2K v1.0 avec alternance Dark Cosmic / Light Editorial / Mixed; CLAUDE.md désigne la v1.1 amendée comme officielle et précise que Light Editorial et Mixed sont suspendus. | SUIVI.md introduction; CLAUDE.md; DESIGN.md v1.1. | La hiérarchie de CLAUDE.md désigne DESIGN.md v1.1 comme référence; corriger l'introduction du suivi après accord du mainteneur. |
| C-03 | Un système OSOS a été étudié précédemment, mais SUIVI.md et IDEES.md rapportent sa décision d'abandon le 05/12. | Conversation antérieure et SUIVI.md §0 / IDEES.md. | Décision documentée comme OSOS écarté; ne pas relancer l'architecture complète. Les idées explicitement gardées (S1–S4, verdicts) restent des propositions/tâches. |
| C-04 | Les nombres de version et la datation ne sont pas uniformes dans le suivi historique : la reprise actuelle indique 2.0.50, une puce historique annonce encore 2.0.49 au 05/12; le CHANGELOG et le paquet doivent arbitrer l'état livré. | SUIVI.md §0; repère de version dans CLAUDE.md. | 2.0.50 est seulement le dernier état rapporté; commit, CHANGELOG et package exacts n'ont pas été indépendamment récupérés. |
| C-05 | Rétention : des valeurs 7 et 14 jours ont été évoquées; une précision ultérieure donne 7/1/3/3 jours pour minutes/présences/événements/relevés, mais config.json est déclaré inaccessible par le suivi. | CLAUDE.md; SUIVI.md §0, §4, §8. | Valeurs voulues/documentées 7/1/3/3; configuration active inconnue, ne pas la déclarer vérifiée. |
| C-06 | Le plan de refonte historique prévoit trois thèmes; DESIGN officiel 1.1 amende cette direction, et le suivi suspend Light Editorial/Mixed. | PLAN-REFONTE-V2.md; DESIGN.md; CLAUDE.md. | La priorité documentaire résout la règle à appliquer; l'historique du plan reste à annoter, pas à réactiver. |

## Inconnues et limites d'accès

| ID | Information non établie | Vérification nécessaire |
|---|---|---|
| U-01 | État du code et des branches locales Claude Code, worktrees, changements non poussés, hooks et réglages réellement actifs. | Pas d'accès à la machine/environnement Claude Code de l'utilisateur. GitHub ne reflète pas nécessairement ces états. |
| U-02 | Relecture intégrale de chacun des 844 fichiers et tâches présentes dans archives, historiques et pièces jointes. | L'arbre complet est inventorié, mais les contenus relus en priorité sont les documents de pilotage et de référence. Le registre couvre les chantiers courants et tâches explicitement recensées dans ces sources; les archives ne sont pas toutes décomposées en tâches. |
| U-03 | Dernier commit, PR fusionnées après l'instantané du texte, version exacte réellement déployée/localement utilisée. | Pas de comparaison complète de l'arbre et du journal de commits pour cette édition. |
| U-04 | Valeurs effectives de collecteur/config.json et état du collecteur sur son hôte. | Fichier sensible/local déclaré non lisible par l'audit historique; pas d'accès à l'hôte. |
| U-05 | État actuel de Supabase, configuration, données, journaux et déploiement. | Aucun contrôle direct effectué. Les nombres dans SUIVI sont des affirmations sourcées, pas des observations de ce travail. |
| U-06 | Validation utilisateur sur des données réelles de D0–D9 et autres pages. Le verdict utilisateur D6 est désormais « validé » (07/12/2026). | Décision utilisateur explicite; les contrôles sur données réelles et appareils restent en attente dans SUIVI.md §0. |
| U-07 | Choix final de stockage/synchronisation de Control Center, accès multi-utilisateur, authentification, hébergement, import du dépôt, automatisation et politique de conflits. | À décider sur les spécifications; toute écriture GitHub/Supabase requiert un accord distinct. |

## Sources principales

| Fichier | SHA (main) | Rôle |
|---|---|---|
| CLAUDE.md | d81142850d6a3f48bdcc5903e098e4c80d207c1 | Règles, hiérarchie, architecture |
| SUIVI.md | 94aebd995c27e255b9eedb00fdedefee511b9974 | État, décisions, PR, prochaines étapes |
| DESIGN.md | 2918e177da3cb630624f0dfcf7ace34e8eb29b26 | Direction artistique Y2K DREAMSCAPE v1.1 |
| PRODUCT.md | 88012a90c9004b29ebf60a2377fac95eff967131 | Positionnement et périmètre produit |
| PLAN-AUDIT-OVERLAP.md | c4404af971c8476b9a49ce8079a2f8ddf4007d06 | Dossiers d'audit et état |
| PLAN-REFONTE-V2.md | 529a176345ba8f43f24113d640f7f632eac20b56 | Lots de refonte |
| IDEES.md | dbe28ec19bd86c17fcc02d25d1d9c6ed3c3aa01a | Idées classées, campagnes, options |
| CALCULS.md | b023d9e19963e2282bdaa0469d63f525c0eaf4ab | Formules, données et limites |
| app/CLAUDE.md | 55c15f1e5b031b6c016c175f1a3f9af2c9a62233 | Invariants du tableau de bord |
| .claude/agents/orchestrateur.md | 04ebe4516b9353e1631ee3461ae740b2c4640329 | Démarrage, routage, délégation, contrôle et autorisations |
| CONFORMITE.md | b7e3745b8f57cb7f8d4f8661bf9d24561b8f5b19 | Vie privée, Twitch, validations juridiques |
| VALIDATION-AGENCES.md | 5efedc3129b08ccafb921bc8a77b19742a92be5b | Entretiens, critères, garde-fous avant démo |
| ROADMAP-COMPLET.txt | 6e2025b0e4de5c8930dafad73c703c021bb4aab5 | Analyses futures; plan indique sections 4 et 5 non commencées |
| CHANGELOG.md | 20eefaec524ee80f3c840f4a280456611becfef0 | Historique versionné jusqu'à tableau de bord 2.0.50 (06/12) |
| LISEZMOI.md | bb379c5fb09f7ff45ae6bfcee4c4f292b41729a9 | Guide utilisateur, rétention documentée, Claude Code |
| DOCKER.md | e4e23d7531c8b7ad06887d1bfce7aaf48357107e | Déploiement Docker et copie du collecteur |
| COUTS-CLIENTS.md | a056bba29b0ec314c374bc07b3967dc8963d26c4 | Dimensionnement par client, hypothèses tarifaires |
| ART_DIRECTION.md | 40f2efcfc08cb1faaada6e86874524f5c5e34936 | Direction artistique historique; à comparer au DESIGN.md canonique |
| UI_DESIGN_SYSTEM.md | 2fb1d29ded7af718d9c9d66d71746087b6fa6ed1 | Système UI historique; statut à vérifier contre la direction actuelle |
| PACK-REPRISE-CLAUDE.md | b1699ee8e79a9ce73139eb68b39739315c4848c5 | Reprise d'audit et état local à revalider |
| captures-c0/INDEX.md | 21ae4db19265d996690a1caab8016417859684f5 | Baseline de captures C0 et limites |
| captures-c0/decisions/DECISIONS-02-12.md | 25ee0a933edafb8fc709b6ba521304b88e6397a6 | Décisions consolidées; liste des fichiers divergents |

