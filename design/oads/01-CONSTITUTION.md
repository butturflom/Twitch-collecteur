# ODC — Overlap Design Constitution
Version 0.1 — TR-03.01 — candidate à réconciliation OPT, 17 décembre 2026.

## Mode d’emploi
Cette reconstruction de 93 règles s’appuie sur le registre DEC v0.1 et les synthèses antérieures. Elle ne prétend pas restituer mot pour mot l’ancien inventaire. V = décision explicite dans le registre ; O = orientation rapportée à vérifier ; P = proposition ; T = test requis. R0 protégé, R1 standard, R2 adaptatif, R3 expérimental : criticités proposées, non autorisations. Une règle O/P/T même classée R0 ne devient pas validée. Les DEC sont des alias de transfert, pas des identifiants du dépôt. Les règles existantes de sécurité, conformité et calcul restent applicables. Aucun changement de code autorisé par ce document.

## Douze lois de lecture (synthèse proposée)
1. Identity First — respecter la cible Playful Intelligence.
2. Data First — l’intégrité analytique prime sur le décor.
3. One Truth — une autorité par fait.
4. Three Representations — trois lectures complémentaires.
5. Preserve Existing — préserver fonctionnalités et données.
6. Reuse Before Create — auditer avant de recréer.
7. Context Continuity — conserver le contexte compatible.
8. User Control — rendre les actions et choix explicites.
9. Accessible by Design — prévoir les alternatives.
10. Adaptive Performance — adapter la qualité sans falsifier les données.
11. Evidence Before Validation — distinguer preuve et intention.
12. Owner Authority — respecter les arbitrages du propriétaire.

## Règles candidates par pilier

### ODC-A — Identité artistique

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-A01 | O | R1 | DEC-013 | Privilégier Soft 3D, low poly stylisé et clarté éditoriale. |
| ODC-A02 | O | R0 | DEC-014 | Conserver des planètes quasi sphériques, à faible relief, sans îles flottantes. |
| ODC-A03 | O | R0 | DEC-015 | Limiter les familles de matériaux cibles aux cinq retenues : Clay, Plastic, Stone, Glass, Ceramic (versions stylisées). |
| ODC-A04 | O | R0 | DEC-016 | Bean : silhouette humanoïde et proportions communes, sans visage. |
| ODC-A05 | O | R0 | DEC-016 | Différencier les Bean uniquement par couleur, sans accessoires ni matériaux distinctifs. |
| ODC-A06 | O | R1 | DEC-018 | Chromatic Toys et violet emblématique ; identité chromatique des streamers. |
| ODC-A07 | O | R1 | DEC-019 | F03 pour l’analytique ; univers immersif sombre. |
| ODC-A08 | O | R1 | DEC-020 | Bricolage Grotesque pour les titres, Manrope pour le corps. |
| ODC-A09 | O | R1 | DEC-021 | V03 inspire le logo ; ne pas le considérer comme asset final. |
| ODC-A10 | O | R1 | DEC-022 | Iconographie hybride, bicolore, libre par défaut. |
| ODC-A11 | T | R3 | DEC-054 | Tester l’attribution déterministe des matériaux avant généralisation. |
| ODC-A12 | T | R3 | DEC-056 | Valider les couleurs exactes et leur contraste avant figer les tokens. |

### ODC-D — Intégrité des données

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-D01 | V | R0 | DEC-003 | Préserver les informations et fonctionnalités existantes. |
| ODC-D02 | P | R0 | DEC-033 | Distinguer viewers simultanés et utilisateurs observés. |
| ODC-D03 | P | R0 | DEC-033 | Distinguer absence de données et zéro. |
| ODC-D04 | P | R0 | DEC-033 | Identifier le dénominateur de tout pourcentage. |
| ODC-D05 | P | R0 | DEC-033 | Distinguer recouvrement directionnel et Jaccard. |
| ODC-D06 | O | R0 | DEC-024 | Partager les définitions et sources entre représentations. |
| ODC-D07 | O | R1 | DEC-032 | Documenter population, période, unité et source de chaque métrique. |
| ODC-D08 | O | R1 | DEC-032 | Documenter limites, couverture et version des calculs. |
| ODC-D09 | P | R0 | DEC-034 | Ne pas inférer de comportements individuels non observés. |
| ODC-D10 | P | R0 | DEC-034 | Identifier explicitement les données fictives. |
| ODC-D11 | V | R0 | DEC-007 | Ne pas introduire d’indice communautaire composite sans étude et validation. |
| ODC-D12 | O | R0 | DEC-030 | Distinguer live, historique, gel et playback. |
| ODC-D13 | O | R0 | DEC-030 | Le gel de consultation ne stoppe pas le collecteur. |
| ODC-D14 | P | R0 | DEC-034 | Identifier toute interpolation ; ne pas la présenter comme observation. |
| ODC-D15 | P | R1 | DEC-033 | Vérifier chaque contrat analytique dans CALCULS.md avant changement. |

### ODC-V — Visualisation

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-V01 | O | R0 | DEC-023 | Conserver trois représentations complémentaires : Functional, Expressive, Immersive. |
| ODC-V02 | O | R1 | DEC-023 | Ne pas imposer un parcours successif entre elles. |
| ODC-V03 | O | R0 | DEC-025 | La taille analytique des planètes représente les viewers simultanés en direct. |
| ODC-V04 | O | R0 | DEC-026 | Anneaux, relief et décor ne codent aucune quantité. |
| ODC-V05 | O | R1 | DEC-027 | Matériaux liés au profil communautaire et à la catégorie ; mapping non fixé. |
| ODC-V06 | O | R0 | DEC-024 | Rendre les valeurs exactes accessibles. |
| ODC-V07 | O | R1 | DEC-029 | Préserver le contexte compatible lors des changements de représentation. |
| ODC-V08 | T | R3 | DEC-051 | Tester la formule de taille, la perspective et les cas hors ligne/inconnu. |
| ODC-V09 | T | R3 | DEC-052 | Spécifier agrégation et échelle des Bean sans supposer de correspondance 1:1. |
| ODC-V10 | T | R3 | DEC-053 | Valider les encodages de relations, distances et intersections. |

### ODC-U — Interface et expérience

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-U01 | O | R1 | DEC-035 | Partager les fondations entre représentations. |
| ODC-U02 | O | R2 | DEC-035 | Adapter profondeur, intensité et arrondis à la fonction. |
| ODC-U03 | O | R1 | DEC-036 | Distinguer tokens primitifs, sémantiques et composants. |
| ODC-U04 | O | R2 | DEC-037 | Adapter cartes, actions, bento et surfaces ouvertes à la hiérarchie. |
| ODC-U05 | O | R2 | DEC-038 | Adapter navigation et sidebar sans perte fonctionnelle. |
| ODC-U06 | O | R1 | DEC-039 | Rendre la portée des filtres explicite. |
| ODC-U07 | O | R2 | DEC-039 | Adapter l’application des filtres à leur coût. |
| ODC-U08 | O | R1 | DEC-040 | Expliquer progressivement les métriques et interactions. |
| ODC-U09 | O | R2 | DEC-041 | Adapter les inspecteurs et panneaux au contexte. |
| ODC-U10 | O | R1 | DEC-043 | Distinguer chargement, vide, erreur et états des données. |
| ODC-U11 | O | R2 | DEC-044 | Prévoir responsive et personnalisation sauvegardable. |
| ODC-U12 | O | R1 | DEC-045 | Justifier les exceptions aux standards. |

### ODC-M — Mouvement

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-M01 | O | R1 | DEC-046 | Privilégier un mouvement doux, ludique, précis et continu. |
| ODC-M02 | O | R0 | DEC-017 | Distinguer gestuelle illustrative et comportement observé. |
| ODC-M03 | O | R1 | DEC-028 | Pas de rotation permanente des planètes par défaut. |
| ODC-M04 | O | R0 | DEC-049 | Ne pas déformer un encodage analytique pour animer. |
| ODC-M05 | O | R1 | DEC-047 | Partager les tokens de mouvement. |
| ODC-M06 | O | R1 | DEC-047 | Prévoir interruption et réduction du mouvement. |
| ODC-M07 | O | R1 | DEC-048 | Distinguer accusé de réception et succès confirmé. |
| ODC-M08 | O | R1 | DEC-049 | Préserver identité et contexte lors des transitions. |
| ODC-M09 | T | R3 | DEC-057 | Tester durées, ressorts, easing et intensités. |
| ODC-M10 | P | R0 | DEC-034 | Ne pas inventer de mobilité individuelle par animation. |

### ODC-T — Architecture technique

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-T01 | V | R0 | DEC-003 | Ne supprimer aucune fonctionnalité par décision autonome. |
| ODC-T02 | V | R0 | DEC-002 | Séparer préparation OPT et refonte effective. |
| ODC-T03 | P | R1 | DEC-010 | Réutiliser l’orchestrateur existant avant d’envisager un remplacement. |
| ODC-T04 | P | R1 | DEC-011 | Intégrer OADS sans source concurrente. |
| ODC-T05 | P | R1 | DEC-058 | Auditer les composants React avant réécriture. |
| ODC-T06 | P | R1 | DEC-058 | Auditer le moteur Three.js avant d’en ajouter un autre. |
| ODC-T07 | P | R0 | DEC-002 | Protéger collecteur et Supabase pendant la transition. |
| ODC-T08 | P | R0 | DEC-033 | Ne pas modifier silencieusement les calculs existants. |
| ODC-T09 | P | R1 | DEC-058 | Prévoir une migration réversible et des tests de non-régression. |
| ODC-T10 | T | R3 | DEC-058 | Vérifier le pipeline Blender et les formats d’assets. |
| ODC-T11 | P | R1 | DEC-050 | Traiter les noms de systèmes comme responsabilités, non comme moteurs imposés. |
| ODC-T12 | P | R1 | DEC-058 | Documenter les dépendances et impacts avant modification majeure. |

### ODC-P — Performance et accessibilité

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-P01 | O | R0 | DEC-031 | Prévoir une alternative 2D accessible aux représentations immersives. |
| ODC-P02 | O | R0 | DEC-031 | Respecter la réduction du mouvement. |
| ODC-P03 | O | R1 | DEC-031 | Ne pas dépendre exclusivement de la couleur pour transmettre une information. |
| ODC-P04 | O | R1 | DEC-031 | Adapter la qualité aux capacités du dispositif. |
| ODC-P05 | O | R1 | DEC-031 | Prioriser les informations essentielles sur le décor. |
| ODC-P06 | O | R1 | DEC-044 | Vérifier le responsive et les interactions alternatives. |
| ODC-P07 | T | R3 | DEC-057 | Mesurer fluidité, latence, mémoire et GPU avant fixer les budgets. |
| ODC-P08 | P | R1 | DEC-045 | Tester les états dégradés et la récupération. |
| ODC-P09 | P | R1 | DEC-045 | Vérifier clavier, focus et contraste des composants. |
| ODC-P10 | P | R1 | DEC-045 | Ne pas déclarer une conformité sans preuves de tests. |

### ODC-G — Gouvernance

| ID | Statut | Criticité proposée | DEC | Règle |
|---|---|---|---|---|
| ODC-G01 | V | R0 | DEC-001 | Playful Intelligence remplace progressivement Deep Space comme cible. |
| ODC-G02 | V | R0 | DEC-002 | Préparer nettoyage et réconciliation avant refonte. |
| ODC-G03 | V | R0 | DEC-004 | OSOS reste hors périmètre. |
| ODC-G04 | V | R0 | DEC-005 | Conserver le Control Center comme vue dérivée. |
| ODC-G05 | V | R0 | DEC-006 | Un fichier, un rôle ; une seule autorité par fait. |
| ODC-G06 | V | R0 | DEC-003 | Préserver le pouvoir de décision du propriétaire. |
| ODC-G07 | P | R1 | DEC-060 | Séparer criticité normative et autorisations N0–N3. |
| ODC-G08 | P | R1 | DEC-011 | Ne pas transformer une illustration en règle normative. |
| ODC-G09 | P | R1 | DEC-060 | Distinguer statut de décision, maturité et état de réalisation. |
| ODC-G10 | P | R1 | DEC-045 | Exiger des preuves avant clôture d’un chantier. |
| ODC-G11 | V | R0 | DEC-012 | Ne pas relancer questionnaires et planches suspendus sans accord. |
| ODC-G12 | P | R1 | DEC-060 | Tracer les conflits et demander arbitrage avant modification incompatible. |

## Application par l’orchestrateur (protocole proposé)
Avant intervention : identifier le lot et l’autorisation réelle, consulter la source d’autorité et les seules règles pertinentes, vérifier le statut DEC, identifier les conflits et critères de preuve. Pendant : conserver les invariants existants, isoler les modifications selon les procédures du dépôt, ne pas résoudre un arbitrage par invention. Après : produire preuves et limites, mettre à jour le suivi existant si autorisé. Une exception R1 doit être justifiée ; une modification R0 validée exige arbitrage ; R2 s’adapte dans le périmètre ; R3 reste expérimental jusqu’à validation.

## Contrôles de sortie
- Artistique : conformité aux orientations confirmées, références contextualisées.
- Analytique : comparaison des valeurs, populations, périodes, états manquants et sources ; aucune formule changée implicitement.
- Fonctionnel : parcours existants et régressions vérifiés.
- Technique : tests, dépendances, retour arrière et limites documentés.
- Accessibilité/performance : mesures réelles et alternatives, pas de seuil inventé.
- Gouvernance : décision, autorisation, source unique et preuves reliées au lot.

## Limites et suite
93 entrées reconstruites, non vérifiées exhaustivement contre les réponses originales. Les classifications R et identifiants ODC sont proposés. Retour OPT, correspondance avec les règles du dépôt et validation propriétaire restent nécessaires. Aucun test runtime, aucune modification GitHub, Supabase ou Claude Code. Les fichiers sources expirés devront être renvoyés si nécessaires. Les quatorze chantiers suspendus restent conservés dans le registre DEC ; aucun n’est réactivé. Prochaine étape : TR-03.02 Foundations.
