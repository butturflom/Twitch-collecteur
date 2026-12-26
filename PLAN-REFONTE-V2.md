# OVERLAP V2 — PLAN DE REFONTE GLOBAL

> **Historique depuis le 09/12/2026** : Y2K DREAMSCAPE est retirée en entier (décision D9-15, `SUIVI.md` §4). Deep Space, qui l'a remplacée, l'a été à son tour : la référence visuelle est `DESIGN.md`, Partie I (« Playful Intelligence », version C). Ce document ne fait plus foi ; il est gardé pour mémoire.
## Plan de reprise pour Claude Code
Mise à jour : 30/11/2026

> **Statut (02/12) : propositions C0 validées ; implémentation par lots réversibles, un à la fois, validation de l'utilisateur entre chaque.**

## 1. Contexte produit et technique à préserver

Overlap est un tableau de bord d'analyse Twitch existant, pas un projet à reconstruire de zéro. Le collecteur Twitch, Supabase, les analyses, les API, les modèles de données et les fonctionnalités existantes doivent être préservés.

La valeur distinctive du produit est la mesure des chevauchements d'audience, des flux/migrations entre communautés, des raids et la lecture détaillée du chat. La Carte reste une pièce signature. Le produit évolue à terme vers des usages streamer et agence, mais ne pas implémenter de multi-tenant ou d'accès client dans le cadre de la seule refonte graphique.

Sources du dépôt à lire avant de commencer :
- `CLAUDE.md` : règles et invariants du dépôt.
- `SUIVI.md` : état réel, décisions et prochaine étape.
- `DESIGN.md` : direction artistique officielle Y2K DREAMSCAPE.
- `PRODUCT.md` : vision, utilisateurs, contraintes et principes produit.
- `app/CLAUDE.md` et `app/LISEZMOI.md` : architecture et conventions du tableau de bord.
- `CALCULS.md` et `CONFORMITE.md` : exactitude des métriques et confidentialité.

Le fichier `twitch-overlap.html` à la racine est généré : ne jamais l'éditer à la main. Le code source du tableau de bord est dans `app/`. Le collecteur racine et sa copie Docker sont distincts : une modification de collecte doit respecter les règles de synchronisation décrites dans `CLAUDE.md`.

## 2. Direction artistique officielle

Référence obligatoire : `DESIGN.md` — **Y2K DREAMSCAPE v1.1** (amendée le 02/12).

Résumé :
- Y2K Nostalgia, Bubble 3D Typography, Soft 3D, Glossy Design, Cosmic Design, Editorial Minimalism.
- Palette de marque : #7045FF, #B65CFF, #F17BD7, #75DFF5, #FFE08A, #FF8DAD.
- Dark Cosmic : #090914, #171426, #261C3C, #393348.
- Light Editorial : #FFFFFF, #F7F5FC, #EEEAF6, #E5DFF2.
- Fonds mixtes : Dark Cosmic pour les surfaces immersives et de marque ; Light Editorial pour les analyses, tables, historiques, profils et paramètres ; Mixed pour les vues combinant présentation, KPI et analyse.
- Typographie Bubble 3D expressive réservée au branding et aux titres majeurs ; typographie fonctionnelle moderne pour toutes les données et interactions. Conserver JetBrains Mono pour les données comparables si pertinent.
- Assets Soft 3D réutilisables ; graphiques de données 2D et rigoureux.
- Motion légère, accessible et compatible avec prefers-reduced-motion.
- Mobile : corriger les défauts (320 et 390 px), sans fonctions propres au téléphone tant que l'usage mobile n'est pas décidé (`DESIGN.md` §10).

Cette charte remplace l'ancienne identité sombre monochrome « L'Observatoire » lorsqu'il y a conflit. Elle ne remplace jamais les exigences de lisibilité, d'exactitude, de confidentialité ou les invariants techniques.

## 3. Chantiers et ordre d'exécution

### Chantier 1 — Audit de l'existant
- Cartographier toutes les pages, sections, composants et états.
- Identifier les composants partagés, les styles historiques et les dépendances.
- Relever les problèmes d'UI/UX et de responsive.
- Identifier les comportements et calculs à ne pas modifier.
- Établir une référence visuelle de l'existant.
- Produire une matrice page × thème cible × composants × risques.
- Utiliser UI UX Pro Max comme aide de recherche ciblée pour les recommandations UX, l'accessibilité, le responsive, les graphiques et la stack React/Three.js ; confronter systématiquement les résultats à DESIGN.md et aux invariants produit.

### Chantier 2 — Propositions visuelles et validation
Préparer des propositions concrètes, sans généraliser de modifications :
- une page immersive Dark Cosmic ;
- une page d'analyse Light Editorial ;
- une page principale Mixed ;
- navigation/sidebar/header ;
- exemple de carte KPI, table et graphique ;
- exemple mobile d'une page complexe.

Présenter les propositions à l'utilisateur et attendre sa validation avant le chantier de généralisation.

### Chantier 3 — Design tokens et thèmes
- Formaliser les tokens de couleurs, gradients, typographies, espacements, rayons, bordures, ombres et motion.
- Créer les thèmes Dark Cosmic et Light Editorial.
- Définir les règles de composition Mixed.
- Vérifier les contrastes et les états focus/disabled/hover.
- Éviter les valeurs arbitraires dispersées dans les composants.

### Chantier 4 — Bibliothèque d'assets
- Commencer par inventorier les prototypes Blender, fichiers .blend, scripts, textures et exports déjà existants ; privilégier leur réutilisation avant toute création de remplacement.
- Évaluer Blender comme outil de création, puis les exports glTF/GLB et leur intégration éventuelle dans le Three.js déjà présent ; ne pas faire de Blender une dépendance d'exécution web.
- Prévoir pour chaque asset un fallback statique lorsque pertinent, un budget de poids/performance, un chargement adapté et la prise en compte de prefers-reduced-motion.
- Définir Orb, Planet, Bubble, Orbit Ring, Star, Liquid Blob, Crystal Shape, Floating Capsule, Cosmic Cloud et Inflated Letter.
- Établir une lumière, des matières et des proportions communes.
- Choisir les techniques/formats selon le besoin réel.
- Optimiser poids, rendu et chargement.
- Ne pas créer un asset juste pour décorer un espace vide.

### Chantier 5 — Composants communs
À noter pour le lot qui touche la barre latérale : corriger le libellé « Données anonymisées » (`app/src/components/app-sidebar.tsx`, `landing.tsx`) en « Données pseudonymisées », car les données sont pseudonymisées, pas anonymisées (aucun code modifié à ce stade).
Refondre progressivement : Buttons, Cards, Stat cards, Navigation, Sidebar, Header, Tabs, Modals, Dropdowns, Tooltips, Tables, Graphiques, Badges, Notifications, Loading, Empty, Error, Skeleton et Viewer components.
Documenter les variantes et vérifier leur comportement dans les deux thèmes.

### Chantier 6 — Refonte page par page
Ordre à confirmer après audit et prototypes. Pour chaque page :
- définir le thème cible et son rôle ;
- conserver les fonctions et la sémantique ;
- appliquer les composants validés ;
- vérifier données, filtres, interactions et états ;
- comparer avant/après ;
- faire valider les étapes significatives.

### Chantier 7 — Responsive et motion
- Mobile : corriger les défauts (320 et 390 px), sans fonctions propres au téléphone tant que l'usage mobile n'est pas décidé (`DESIGN.md` §10). Desktop et tablette : vérifier les compositions.
- Ajouter seulement les animations utiles.
- Respecter prefers-reduced-motion.
- Vérifier performances, stabilité et accessibilité clavier.

### Chantier 8 — Validation et livraison
- Tests de non-régression fonctionnelle.
- Vérification des graphiques et chiffres.
- Contrôles responsive.
- Build et contrôles TypeScript existants.
- Vérification visuelle par capture.
- Documentation et suivi mis à jour.
- Chaque lot doit être réversible.

## 4. Critères d'acceptation

- Direction artistique respectée dans les composants et les pages.
- Typographie expressive réservée aux zones de marque.
- Typographie fonctionnelle lisible partout.
- Alternance Dark Cosmic / Light Editorial / Mixed justifiée par la fonction de la page.
- Assets cohérents, réutilisables et optimisés.
- Graphiques 2D précis, avec axes, légendes, tooltips et limites de mesure.
- Responsive conçu, pas simplement réduit.
- Animations discrètes, performantes et désactivables selon la préférence système.
- Aucune régression de collecte, d'API, de calcul, de confidentialité ou de fonctionnalité.
- Tests et documentation à jour.

## 5. Hors périmètre sans nouvelle décision

- Réécriture du collecteur Twitch.
- Migration ou refonte de la base Supabase.
- Changement des métriques ou de leurs formules.
- Implémentation de comptes, partage, multi-tenant ou facturation.
- Remplacement du moteur de la Carte.
- Dépendances lourdes ou refonte technique globale motivée uniquement par le style.

## 6. Première action à la reprise

1. Lire les documents de référence listés plus haut, en respectant la hiérarchie de `CLAUDE.md`.
2. Examiner le code source réel dans `app/` et cartographier les pages/composants.
3. Produire l'audit et la matrice des thèmes.
4. Préparer les propositions visuelles représentatives.
5. Présenter les résultats et attendre la validation de l'utilisateur.

**Ne pas coder la refonte globale avant validation.** Un prototype isolé peut être proposé si nécessaire, sans toucher aux parcours existants.


## Outillage complémentaire — UI UX Pro Max et Blender

Le chantier C1 est détaillé dans [DOSSIER-C1-OUTILLAGE-DESIGN-3D.md](DOSSIER-C1-OUTILLAGE-DESIGN-3D.md). UI UX Pro Max est un assistant de recommandations et d'audit, pas une autorité de design : DESIGN.md reste la référence visuelle d'Overlap et les règles produit/techniques restent prioritaires. Blender sert à produire les assets ; le pipeline web doit être évalué avec le Three.js existant, sans présumer qu'une scène 3D temps réel est toujours préférable à un rendu 2D optimisé.

Aucune installation ou modification du code n'est implicite. Les résultats d'outils, prototypes et choix d'assets doivent être présentés pour validation avant intégration.


## Gouvernance des agents et outils IA — dossier C2

Le dossier [DOSSIER-C2-GOUVERNANCE-AGENTS-SKILLS-OUTILS.md](DOSSIER-C2-GOUVERNANCE-AGENTS-SKILLS-OUTILS.md) complète les règles de travail de la refonte. L'orchestrateur reste le point d'entrée ; audit, verifier, UI UX Pro Max et Three.js sont conservés comme outils spécialisés. React Three Fiber reste conditionnel tant que la dépendance n'est pas justifiée. Playwright, Spline et Higgsfield doivent être utilisés avec des périmètres d'accès, de confidentialité et de persistance explicites. Les suggestions de skills et les délégations ne valent jamais autorisation de modifier le projet.

Les audits et vérifications restent distincts des modifications. Code, SQL, données, permissions, réglages, hooks, dépendances, branches et déploiements nécessitent une autorisation explicite et bornée. Aucun changement d'outillage ou de configuration n'est autorisé par le seul fait que C2 soit documenté.
