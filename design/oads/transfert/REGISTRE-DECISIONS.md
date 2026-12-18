# Overlap — TR-02.01 | Registre de consolidation v0.1

Date : 17 décembre 2026. Statut : consolidation initiale, à réconcilier avec le retour OPT de Claude Code. Ce fichier est un dossier de transfert, pas une nouvelle source d'autorité du dépôt.

## Lecture et provenance

V = décision explicite identifiable ; O = orientation artistique rapportée dans la synthèse des échanges, à rapprocher de la réponse originale ; P = proposition non approuvée ; T = paramètre ou faisabilité à tester ; H = historique ; S = suspendu. Une orientation ne valide ni une implémentation ni les détails d'une image. Les identifiants DEC ci-dessous sont provisoires et ne remplacent pas les identifiants existants. Ne pas les assimiler aux anciens P-001–233 sans table de correspondance vérifiée.

## 1. Décisions et gouvernance

| ID | Statut | Décision / portée | Provenance |
|---|---|---|---|
| DEC-001 | V | Playful Intelligence devient la direction officielle et remplace progressivement Deep Space. | Choix B, échange courant |
| DEC-002 | V | Préparer nettoyage et réconciliation avant refonte. | Échange courant, prompt OPT transmis |
| DEC-003 | V | Ne pas supprimer fonctionnalités ou informations par décision autonome. | Échanges MVP, 30/11 |
| DEC-004 | V | OSOS hors périmètre. | SUIVI.md l.130 |
| DEC-005 | V | Control Center conservé, vue dérivée de SUIVI et IDEES. | SUIVI.md l.186, D5 du 08/12 |
| DEC-006 | V | Un fichier, un rôle ; une seule autorité par fait. | CLAUDE.md l.102 |
| DEC-007 | V | Aucun indice communautaire composite avant étude de robustesse et validation utilisateur. | SUIVI.md l.130 |
| DEC-008 | H | Deep Space : ancienne cible artistique, implémentation à préserver pendant transition. | SUIVI.md l.6–12, 134 ; DEC-001 |
| DEC-009 | H | Y2K Dreamscape retirée ; ART_DIRECTION et UI_DESIGN_SYSTEM historiques. | CLAUDE.md l.55 |
| DEC-010 | P | Conserver et aligner l'orchestrateur existant ; ne pas créer un second système. | Plan OPT transmis ; efficacité non testée |
| DEC-011 | P | OADS référentiel spécialisé, sans registre concurrent. | Plan OPT ; intégration à valider |
| DEC-012 | V | Mettre en pause les questionnaires et planches supplémentaires. | Synthèse des échanges antérieurs |

## 2. Fondations artistiques

Les lignes O reposent sur la synthèse de travail DA00–DA09, non sur une relecture exhaustive des réponses originales. Elles servent de cible de réconciliation, non de mandat de développement.

| ID | Statut | Orientation | Repère |
|---|---|---|---|
| DEC-013 | O | Soft 3D, stylized low poly, univers jouet, lumière douce, clarté éditoriale. | DA00 |
| DEC-014 | O | Planètes quasi sphériques, relief faible, décor discret, pas d'îles flottantes. | DA01 |
| DEC-015 | O | Cinq matériaux : Soft Clay, Soft Plastic, Stylized Stone, Soft Glass, Ceramic. | DA02 |
| DEC-016 | O | Bean humanoïde simplifié, silhouette et proportions communes, sans visage ; couleur seule différencie. | DA03, DA07 |
| DEC-017 | O | Gestuelle illustrative distincte du comportement analytique observé. | DA03, DA09 |
| DEC-018 | O | Chromatic Toys, violet emblématique, couleurs propres aux streamers. | DA04 |
| DEC-019 | O | F03 pour l'analytique, surfaces adaptées, univers immersif sombre. | DA07 |
| DEC-020 | O | Bricolage Grotesque titres, Manrope corps. | DA05 T03 |
| DEC-021 | O | V03 inspiration du logo : lettrage épais, planète violette, orbite dorée ; pas un logo final. | DA05 |
| DEC-022 | O | Icônes hybrides 2D line/filled et 3D, bicolores, libres par défaut. | DA06 |

## 3. Données et représentations

| ID | Statut | Orientation / contrainte | Repère |
|---|---|---|---|
| DEC-023 | O | Trois représentations complémentaires : Functional, Expressive, Immersive ; pas de parcours obligatoire. | DA07 |
| DEC-024 | O | Définitions et sources communes, valeurs exactes accessibles. | DA07.08 |
| DEC-025 | O | Taille des planètes = viewers simultanés en direct ; formule non fixée. | DA07.04 |
| DEC-026 | O | Anneaux, relief et décor sans signification quantitative. | DA07.04 |
| DEC-027 | O | Matériaux liés au profil communautaire et à la catégorie Twitch ; correspondance à définir. | DA07.04 |
| DEC-028 | O | Animation planétaire déclenchée par interaction/événement, pas de rotation permanente par défaut. | DA07.04 |
| DEC-029 | O | Contexte, filtres, sélection et temps conservés lorsque compatibles ; incompatibilités explicites. | DA07.05 |
| DEC-030 | O | Live, historique, gel, playback distincts ; gel de consultation ne stoppe pas le collecteur. | DA07.05 |
| DEC-031 | O | Accessibilité par défaut, contraste, alternative 2D, réduction du mouvement, qualité adaptative. | DA07.06–07 |
| DEC-032 | O | Registre de métriques, définitions, provenance, limites, versions et tests communs. | DA07.08 |
| DEC-033 | P | Ne jamais confondre absence de données et zéro, viewers simultanés et population observée, recouvrement directionnel et Jaccard. Vérifier les contrats existants dans CALCULS.md. | Consolidation analytique |
| DEC-034 | P | Ne pas inférer de déplacements ou comportements individuels non observés ; ne pas présenter des données fictives comme réelles. | Consolidation analytique |

## 4. UI et mouvement

| ID | Statut | Orientation | Repère |
|---|---|---|---|
| DEC-035 | O | Fondations communes, profondeur et intensité adaptées à la fonction ; arrondis modérés. | DA08.00 |
| DEC-036 | O | Tokens primitifs, sémantiques et composants ; personnalisation encadrée. | DA08.01 |
| DEC-037 | O | Actions, cartes, bento et surfaces ouvertes selon importance et contexte. | DA08.02–03 |
| DEC-038 | O | Sidebar adaptable, navigation locale, recherche et accès aux représentations. | DA08.04 |
| DEC-039 | O | Filtres à portée explicite, application adaptée au coût, sélection communautaire et temporelle. | DA08.05 |
| DEC-040 | O | Composants analytiques adaptés à la complexité, explications progressives, synchronisation contrôlée. | DA08.06 |
| DEC-041 | O | Inspecteurs et panneaux adaptatifs, informations progressives. | DA08.07 |
| DEC-042 | O | Immersion intégrée ou plein écran, caméra guidée/libre, couches et populations adaptatives. | DA08.08 |
| DEC-043 | O | États chargement/vide/erreur/données distincts, feedback et récupération adaptés. | DA08.09 |
| DEC-044 | O | Layout responsive et workspaces personnalisables avec sauvegarde/restauration. | DA08.10 |
| DEC-045 | O | Validation artistique, fonctionnelle, analytique, technique et accessibilité ; exceptions justifiées. | DA08.11 |
| DEC-046 | O | Mouvement doux, ludique, précis, continu, adaptatif ; priorité aux données. | DA09.00 |
| DEC-047 | O | Tokens de mouvement partagés, interruptions et réduction du mouvement. | DA09.01 |
| DEC-048 | O | Micro-interactions adaptées ; retour immédiat distinct de succès confirmé. | DA09.02 |
| DEC-049 | O | Transitions préservant contexte et identité ; pas de déformation des données. | DA09.03 |
| DEC-050 | P | Noms Playful Flow, Playful Touch, Playful Continuity ; OUI, OMS, OTR, OMR comme responsabilités logiques, pas moteurs imposés. | Consolidation OADS |

## 5. Paramètres non validés et arbitrages

| ID | Statut | Sujet à traiter avant implémentation |
|---|---|---|
| DEC-051 | T | Formule de taille des planètes, taille minimale, perspective et cas hors ligne/inconnu. Conserver la distinction existante hors ligne/inconnu (SUIVI.md l.126). |
| DEC-052 | T | Échelle, agrégation et signification des couleurs des Bean ; pas de correspondance 1:1 implicite. |
| DEC-053 | T | Encodage des relations, intersections, particules, distances et layouts. |
| DEC-054 | T | Affectation déterministe des matériaux et identité générative. |
| DEC-055 | T | Logo final, fichiers vectoriels/3D et licence des ressources. |
| DEC-056 | T | Hex exacts, contraste, ratios, tailles typographiques, rayons, espacements, bibliothèque d'icônes. |
| DEC-057 | T | Durées, easing, ressorts, intensités, budgets GPU et seuils de performance. |
| DEC-058 | T | Architecture React/Three.js, pipeline Blender, compatibilité et stratégie de migration. |
| DEC-059 | P | Pilote Community Intelligence et ordre des lots : à valider après OPT. |
| DEC-060 | P | Constitution ODC, hiérarchie R0–R3 indépendante des autorisations N0–N3 : à réconcilier. |

## 6. Travaux suspendus (aucune suppression)

| ID | Statut | Chantier |
|---|---|---|
| DEC-061 | S | DA09.04 Character Animation |
| DEC-062 | S | DA09.05 Planet Animation |
| DEC-063 | S | DA09.06 Data Animation |
| DEC-064 | S | DA09.07 Camera Motion |
| DEC-065 | S | DA09.08 ODVS Transitions |
| DEC-066 | S | DA09.09 Event Animation |
| DEC-067 | S | DA09.10 Motion Accessibility & Performance avancé ; fondamentaux toujours applicables |
| DEC-068 | S | DA09.11 Motion Master |
| DEC-069 | S | DA10 Lighting & Rendering |
| DEC-070 | S | DA11 Biomes |
| DEC-071 | S | DA12 Page Composition |
| DEC-072 | S | DA13 Generative Identity |
| DEC-073 | S | DA14 Themes |
| DEC-074 | S | DA15 Complete Mockups |

## 7. Intégration dans le dépôt (proposition, non exécutée)

- SUIVI.md : enregistrer DEC-001/002 comme nouvelle décision, avec lien de remplacement limité à la cible artistique. Ne pas invalider en bloc les décisions produit du 09/12.
- DESIGN.md : cible Playful Intelligence, distinguer règles actives, orientations à confirmer et paramètres candidats. Documenter le statut transitoire de l'implémentation Deep Space.
- CLAUDE.md : pointer vers l'autorité active après réconciliation ; conserver la règle un fichier/un rôle.
- IDEES.md : propositions et chantiers suspendus, sans les marquer terminés.
- CALCULS.md : autorité des calculs ; aucune modification de formule dans cette mission.
- Control Center : dériver les statuts des sources existantes selon D5 ; ne pas importer ce registre comme deuxième vérité.
- Archives : conserver anciennes directions et références ; ne pas effacer l'historique.

## 8. Critères de clôture TR-02.01

Consolidation initiale réalisée. Clôture définitive conditionnée à : rapprochement des orientations O avec les réponses originales ; vérification des alias et contradictions historiques ; retour OPT ; réconciliation des sources d'autorité ; validation des arbitrages réellement bloquants. Les inventaires antérieurs de 233 propositions, 110 contradictions et 93 règles candidates ne sont pas des registres exhaustifs vérifiés. Ce document ne prétend pas les remplacer.

Aucune modification du dépôt, de Supabase, du collecteur ou de l'orchestrateur ; aucun test runtime. Les anciens fichiers expirés et les sources originales non disponibles devront être récupérés si nécessaires. Les classifications, identifiants et destinations proposés sont des choix de consolidation, non des décisions utilisateur supplémentaires.

## Addendum — validation des quatre blocs A–D (17/12)

Identifiants provisoires, à mapper vers SUIVI D17-1–4 et décisions suivantes ; DEC-010/011 sont désormais approuvés dans cette portée.

| ID | Statut | Décision |
|---|---|---|
| DEC-075 | V | OADS dans design/oads/ |
| DEC-076 | V | DESIGN point d'entrée artistique |
| DEC-077 | V | Deep Space historique et référence de migration |
| DEC-078 | V | Préserver décisions non visuelles |
| DEC-079 | V | T0 sous conditions de préservation et autorisations Git |
| DEC-080 | V | Préparer restauration Git sous conditions |
| DEC-081 | V | T1 référence de non-régression |
| DEC-082 | V | Maintenir protections Supabase |
| DEC-083 | V | Orchestrateur existant assure conformité |
| DEC-084 | V | Control Center existant conservé |

Portée : validation des blocs dans la conversation, pas preuve d'inscription dans le dépôt. Q5 suspendre visuel seulement ; Q6 règles et tokens dans dépôt, ressources sensibles/licenciées à part ; Q9 aucune opération destructive ; Q10 vérifier protection ; Q11 distinguer cible officielle et état livré.
