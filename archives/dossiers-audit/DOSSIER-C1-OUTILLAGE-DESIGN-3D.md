# DOSSIER-C1 — Outillage de conception UI/UX et pipeline d'assets 3D

**Statut : chantier préparé et ajouté à la feuille de route. Aucun outil installé, aucun asset modifié, aucun code applicatif changé.**
**Date : 30 novembre 2026.**

## 1. Objectif

Préparer une méthode de conception visuelle reproductible pour la refonte d'Overlap, en combinant :

- **UI UX Pro Max** comme référentiel d'aide à la conception, d'audit UX et de recommandations techniques ;
- **Blender** comme outil de création et de finition des assets 3D ;
- **Three.js**, déjà présent dans le projet, comme piste d'intégration/rendu web à confirmer selon les prototypes existants ;
- **DESIGN.md — Y2K DREAMSCAPE v1.0** comme autorité artistique du projet.

Ce chantier complète C0 (baseline et prototypes) et prépare les chantiers de design system, d'assets, de composants et de refonte page par page. Il ne les remplace pas et ne vaut pas autorisation d'implémentation.

## 2. Axe A — UI UX Pro Max

Dépôt étudié : https://github.com/nextlevelbuilder/ui-ux-pro-max-skill

Fichiers consultés : README.md et .claude/skills/ui-ux-pro-max/SKILL.md sur la branche principale au moment de la préparation.

### Capacités identifiées dans la version consultée

Le README et le skill décrivent notamment :
- un moteur de recommandations de design system ;
- 80 styles UI recherchables (51 actifs selon le README) ;
- 194 palettes / profils de raisonnement produit ;
- 74 associations typographiques ;
- 141 recommandations UX ;
- des recommandations de graphiques, icônes, animations et 23 stacks annoncées dans le SKILL.md ;
- des recherches ciblées par domaine et par stack, avec génération de design system et export de tokens.

Le dépôt est sous licence MIT selon son README. Les capacités et nombres indiqués sont ceux annoncés par le dépôt consulté ; ils ne constituent pas une validation indépendante de la qualité de chaque recommandation.

### Usage proposé pour Overlap

1. Auditer des problèmes UX concrets : navigation, filtres, tableaux denses, états vides/erreur, focus, clavier, mobile, graphiques et interactions.
2. Faire des recherches ciblées pour React, Three.js et les domaines UX concernés, au lieu de demander au skill de redessiner toute l'application.
3. Comparer ses recommandations à DESIGN.md, PRODUCT.md, CALCULS.md et aux invariants techniques.
4. Utiliser les résultats comme pistes et checklists, puis arbitrer avec l'utilisateur.
5. Conserver les choix retenus dans les documents Overlap plutôt que de dépendre d'une recommandation volatile du skill.

### Règles de priorité

- DESIGN.md reste l'autorité pour la direction artistique : Y2K Nostalgia, Bubble 3D Typography, Soft 3D, Glossy, Cosmic et Editorial Minimalism, avec fonds Dark Cosmic / Light Editorial / Mixed.
- PRODUCT.md, CALCULS.md, CONFORMITE.md et les règles du dépôt restent prioritaires pour le produit, les données, la confidentialité et les calculs.
- Les recommandations génériques du skill ne doivent pas remplacer la charte, ni imposer une palette, une typographie ou un style concurrent.
- Une recommandation qui implique une nouvelle dépendance, une refonte d'architecture, une modification d'interaction ou un changement fonctionnel doit être présentée et approuvée avant exécution.
- Ne pas exécuter `--persist`, `--force`, une installation ou une génération de fichiers dans le dépôt sans autorisation explicite.
- Ne pas envoyer de données privées ou de données de production dans les requêtes du moteur de recherche du skill.

### Première expérimentation prévue

Sur une copie de travail ou un environnement de conception isolé, sans toucher à l'application :
- générer une recommandation pour un dashboard analytique Twitch existant, avec contrainte Y2K Dreamscape et densité élevée ;
- rechercher séparément des règles UX pour les tables denses, la navigation responsive, l'accessibilité clavier et les graphiques analytiques ;
- demander les recommandations de stack React et Three.js uniquement pour les sujets correspondants ;
- comparer les sorties à la charte actuelle et consigner les apports, contradictions et recommandations rejetées.

Livrable attendu : une courte évaluation UI UX Pro Max appliquée à Overlap, avec les recommandations adoptées / adaptées / rejetées et leurs raisons.

## 3. Axe B — Blender et bibliothèque 3D Overlap

### Intention

Réutiliser en priorité les prototypes de planètes déjà réalisés avec Blender et Claude Code. Ne pas les remplacer avant d'avoir examiné les fichiers sources, les rendus et leur méthode de génération.

Blender doit servir à créer et préparer les assets : géométrie, matériaux, éclairage, caméra, animation éventuelle et export. Il ne doit pas devenir automatiquement une dépendance d'exécution de l'application web.

### Inventaire à réaliser

- retrouver les fichiers .blend, scripts Blender, textures, rendus et exports existants ;
- identifier ce qui est une scène Blender, un rendu 2D, une animation ou un modèle 3D temps réel ;
- repérer les dépendances, licences et éventuelles textures externes ;
- mesurer le poids, le nombre de polygones, les matériaux et les textures ;
- vérifier la cohérence avec la charte (matières glossy/gel, lumière douce, palette, volumes bubble/cosmic) ;
- classer les éléments réutilisables, à optimiser, à refaire ou à abandonner après avis de l'utilisateur.

### Piste d'intégration web à évaluer

Le projet utilise déjà Three.js et possède un prototype Soft3DScene avec fallback et prise en compte de reduced motion, selon l'audit C0. La piste prioritaire à évaluer est donc :

**Blender → export glTF/GLB optimisé → chargement ciblé dans le rendu Three.js existant**, si le prototype et les besoins le justifient.

À vérifier avant tout choix :
- compatibilité des matériaux et lumières après export ;
- poids des modèles et textures, temps de chargement et mémoire GPU ;
- nombre de polygones, niveaux de détail et visibilité mobile ;
- compression géométrique/textures si utile, après mesure ;
- chargement différé et fallback statique ;
- comportement lorsque WebGL est indisponible ;
- respect de prefers-reduced-motion ;
- absence d'impact sur la navigation, les graphiques et la lisibilité des données.

Les formats et optimisations ci-dessus sont des pistes à tester, pas des décisions d'architecture déjà prises. Un rendu 2D pré-calculé peut être préférable pour certains éléments décoratifs si la 3D temps réel n'apporte pas de valeur d'interaction.

### Bibliothèque cible à étudier

À partir de DESIGN.md : Planet, Orb, Orbit Ring, Bubble, Star, Liquid Blob, Crystal Shape, Floating Capsule, Cosmic Cloud et Inflated Letter.

Chaque asset retenu devra avoir :
- un usage et une page cible identifiés ;
- une source éditable conservée ;
- un export web optimisé ;
- une variante statique/fallback si pertinente ;
- des règles de lumière, matériaux, échelle et palette cohérentes ;
- des critères de poids, de qualité et de performance ;
- une validation visuelle avant intégration.

Ne pas créer une collection décorative exhaustive sans besoin produit. Les assets doivent soutenir la marque, l'orientation ou la compréhension de l'interface.

## 4. Séquence proposée

| Étape | Travail | Résultat |
|---|---|---|
| C1.1 | Inventaire des prototypes Blender et assets existants | État des lieux des sources et exports |
| C1.2 | Expérimentation UI UX Pro Max en lecture/recherche | Évaluation appliquée à Overlap |
| C1.3 | Définition des règles de pipeline Blender → web | Formats, limites de poids et critères d'export proposés |
| C1.4 | Sélection de 1 à 3 assets pilotes | Périmètre pilote soumis à validation |
| C1.5 | Prototypes isolés et comparaison rendu 3D / fallback | Démonstration visuelle sans remplacement en production |
| C1.6 | Revue utilisateur et décision | Autorisation ou refus d'intégration, asset par asset |

Les étapes peuvent être préparées en parallèle lorsque leurs dépendances le permettent. L'inventaire réel des fichiers Blender est un préalable à toute décision de réutilisation.

## 5. Dépendances avec la feuille de route Overlap

- **C0** : fournit la baseline visuelle et les scénarios de démonstration ; captures de référence en démo faites le 02/12 (voir C0 §9) ; validation visuelle et prototypes restent à faire.
- **C1** : prépare les outils, les règles de conception et les assets pilotes.
- **D — Design tokens et thèmes** : reste fondé sur DESIGN.md ; UI UX Pro Max peut aider à vérifier des choix, pas les remplacer.
- **Chantier assets** : C1 prépare son inventaire et son pipeline avant la production de la bibliothèque.
- **Chantier composants / refonte page par page** : ne démarre qu'après validation des propositions visuelles et des règles applicables.
- **Carte** : le moteur existant est préservé ; toute animation ou scène 3D nouvelle doit être évaluée séparément et ne doit pas être confondue avec les planètes décoratives.

## 6. Garde-fous et critères de sortie

Aucun changement n'est autorisé implicitement par ce dossier. Préserver :
- toutes les pages, fonctions, filtres, interactions et états ;
- les calculs et la distinction exact / estimé HLL ;
- les flux Twitch, Supabase, APIs, tables et données ;
- la confidentialité et les règles de pseudonymisation ;
- le moteur historique de la Carte et le bridge legacy ;
- le build HTML autonome Vite et le script de publication ;
- le mode démo et la compatibilité existante.

Le chantier C1 est prêt à être lancé lorsque :
1. l'inventaire des sources Blender et des assets existants est disponible ;
2. les recherches UI UX Pro Max ont été évaluées sans écriture automatique ;
3. une proposition de pipeline et de critères de performance est documentée ;
4. les assets pilotes et leurs usages sont présentés ;
5. l'utilisateur a choisi ce qui peut être prototypé puis intégré.

**Aucune installation, génération persistée, modification de source, de modèle, d'asset, de configuration, de branche ou de déploiement n'a été effectuée pendant la préparation de ce dossier.**
