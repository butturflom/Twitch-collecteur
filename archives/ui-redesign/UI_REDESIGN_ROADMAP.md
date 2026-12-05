# Roadmap de Refonte — OVERLAP : Y2K DREAMSCAPE

> **Méthode d’exécution** : Chaque lot est autonome, développé dans un worktree isolé (`.claude/agents/orchestrateur.md`), vérifié par `npm run build` dans `app/` (`tsc --noEmit` + `vite build` + `app/scripts/publier.mjs`) et validé visuellement par captures Chrome headless sur `?demo` (`SUIVI.md` §9).
> **Règle de parallélisme** : Un seul lot actif modifie un fichier donné à la fois. Les lots marqués parallélisables ne partagent aucun fichier critique.
> **Invariants intouchés** : `collecteur.mjs`, `collecteur/`, `schema.sql`, `app/src/legacy/legacy.js` (logique métier/calculs/moteur Carte), `app/src/legacy/bridge.ts` (contrats d’événements).

---

## Vue d’ensemble & Graphe des dépendances

```text
LOT 00 (Audit & Socle) ──▶ LOT 01 (Overlap Art Lab + Gate DA)
                                 │
                                 ▼
                           LOT 02 (Design System & Dual-Surface Tokens)
                                 │
                                 ▼
                           LOT 03 (Shell, Navigation, Filtres Legacy & Mixed Layout)
                                 │
          ┌──────────────────────┼──────────────────────┐
          ▼                      ▼                      ▼
    LOT 04 (Intro &         LOT 06 (Charts,        LOT 07 (Audiences
     Landing)                Galaxy & Map HUD)      & Rosters)
                                 │
                                 ▼
                           LOT 05 (Vue d'ensemble Mixed)
                                 │
                                 ▼
                           LOT 08 (Exploration & Config :
                            Par chaîne, Par jeu, Chat, Clip, Réglages)
                                 │
                                 ▼
                           LOT 09 (Soft 3D Assets, Motion & Poids Bundle)
                                 │
                                 ▼
                           LOT 10 (Responsive, WCAG AA, QA & Bascule Docs)
```

### Synthèse des priorités & ordonnancement
1. **Bloquants critiques (à lancer dans l’ordre)** : `LOT 00` → `LOT 01` (validation humaine obligatoire) → `LOT 02` → `LOT 03`.
2. **Chantiers prioritaires à fort impact produit** : `LOT 04` (image de marque / prospection) et `LOT 05` (Vue d’ensemble mixte), puis `LOT 06` (Data viz & Carte).
3. **Chantiers parallélisables après `LOT 03` (sur fichiers disjoints)** : `LOT 04` et `LOT 07` peuvent tourner en parallèle dès que `LOT 02`/`LOT 03` sont fusionnés (sous réserve que `LOT 06` pose d’abord les couleurs dynamiques des graphiques si `LOT 05`/`LOT 07` en dépendent, ou que `LOT 06` passe avant `LOT 05`).
4. **Chantiers de finition & stabilisation** : `LOT 08` → `LOT 09` → `LOT 10`.

---

## Détail des Chantiers (Lots)

### LOT 00 — Audit complet, gouvernance et captures de référence
- **ID** : `LOT 00`
- **Nom** : Audit complet, gouvernance et captures de référence
- **Objectif** : Établir l’état réel du dépôt, formaliser la DA Y2K Dreamscape, poser la documentation de pilotage et constituer un jeu de captures de référence avant toute modification visuelle.
- **Contexte** : L’application repose sur un pont `legacy.js` + React 19 + Tailwind v4 compilé en fichier unique (`twitch-overlap.html`), avec un suivi existant (`SUIVI.md`, `IDEES.md`, `DESIGN.md`).
- **Périmètre** : Inspection complète du code et de la doc ; création de `ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md`, `UI_REDESIGN_ROADMAP.md`, `UI_REDESIGN_STATUS.md`, `UI_REDESIGN_BACKLOG.md`, `UI_REDESIGN_ACCEPTANCE.md` ; prise des captures baseline `?demo` des 9 onglets + Landing.
- **Hors périmètre** : Toute modification de code TSX/CSS/JS, toute migration SQL, tout changement de `DESIGN.md`.
- **Pages concernées** : Toutes (lecture seule et captures).
- **Composants concernés** : Aucun modifié.
- **Dépendances** : Aucune (lot initial).
- **Risques** : Desynchronisation entre `SUIVI.md` (plan P1–P7) et les lots UI si les périmètres se croisent ; faux positifs dans `scripts/audit-projet.mjs` si des chemins inexistants sont cités.
- **Priorité** : P0 — Bloquant.
- **Complexité** : M (documentation faite ; reste captures baseline).
- **Critères d’acceptation** : Les 6 documents de pilotage sont cohérents et alignés sur les vrais fichiers ; `scripts/audit-projet.mjs` signale 0 lien cassé issu des nouveaux docs ; dossier de captures baseline archivé hors code livré.
- **Tests** : Exécution de `npm run build` dans `app/` (vérification de l’état sain initial) et captures Chrome headless sur `?demo`.
- **Definition of Done** : Documents validés par l’utilisateur + baseline visuelle enregistrée.
- **Fichiers potentiellement concernés** : `ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md`, `UI_REDESIGN_ROADMAP.md`, `UI_REDESIGN_STATUS.md`, `UI_REDESIGN_BACKLOG.md`, `UI_REDESIGN_ACCEPTANCE.md`.
- **Prérequis** : Aucun.
- **Livrables** : Suite documentaire de pilotage + captures de référence (`LOT 00`).

---

### LOT 01 — Overlap Art Lab & Validation de la Direction Artistique
- **ID** : `LOT 01`
- **Nom** : Overlap Art Lab & Validation DA (Y2K Dreamscape)
- **Objectif** : Construire un laboratoire de prototypage interactif (`?artlab`, mode dev uniquement) pour valider visuellement la typographie Bubble 3D, les palettes Dark Cosmic / Light Editorial, les objets Soft 3D / Glossy et un aperçu du dashboard avant de modifier l’application réelle.
- **Contexte** : `PRODUCT.md` principe 5 impose de « prototyper avant de toucher au code pour tout changement visuel important ». L’architecture `?demo` dans `app/src/main.tsx` offre un mécanisme éprouvé sans impact sur `twitch-overlap.html`.
- **Périmètre** : Entrée `?artlab` dans `app/src/main.tsx` (derrière `import.meta.env.DEV`) ; dossier `app/src/dev/art-lab/` contenant Typography Lab, Color & Contrast Lab, 3D & Glossy Asset Lab, Dual-Surface Component Lab, Light/Dark Transition Preview, et Dashboard Preview (alimenté par `app/src/dev/demo.ts`). Tests de polices display/fonctionnelle locales.
- **Hors périmètre** : Modification des écrans de production (`App.tsx`, onglets existants, `index.css` de prod — les prototypes CSS restent scopés sous `.artlab` tant que `LOT 02` n’est pas lancé).
- **Pages concernées** : Nouvelle vue dev-only `?artlab` uniquement.
- **Composants concernés** : Primitives isolées de démonstration dans `app/src/dev/art-lab/`.
- **Dépendances** : `LOT 00`.
- **Risques** : Dérive entre le lab et les vrais composants ; choix d’une police Bubble trop lourde pour le bundle singlefile.
- **Priorité** : P0 — Bloquant (porte d’entrée Go/No-Go).
- **Complexité** : M (Modèle recommandé : `Opus 5.5` high pour le design initial + `Sonnet 5.5` medium pour l’assemblage des onglets du lab, selon `SUIVI.md` §7).
- **Critères d’acceptation** : Tous les 6 modules de l’Art Lab rendent à 1440px et 390px sous `npm run dev` ; ratio de contraste mesuré ≥ 4,5:1 pour chaque paire texte/fond ; bundle de prod inchangé (`npm run build` identique à `LOT 00`) ; validation humaine explicite (« Go ») sur les pistes typographiques, glossy et de transition Mixed.
- **Tests** : `tsc --noEmit`, `npm run build` (vérifier exclusion prod), captures Chrome headless de `?artlab` sur chacun des sous-onglets.
- **Definition of Done** : Validation utilisateur enregistrée dans `UI_REDESIGN_STATUS.md` et décisions de DA figées dans `ART_DIRECTION.md`.
- **Fichiers potentiellement concernés** : `app/src/main.tsx`, nouveau dossier `app/src/dev/art-lab/` (ex. ArtLab.tsx, sections et styles isolés à créer).
- **Prérequis** : `LOT 00` terminé.
- **Livrables** : Interface `?artlab` fonctionnelle + captures de validation + décision Go/No-Go.

---

### LOT 02 — Design System, Jetons & Moteur Dual-Surface
- **ID** : `LOT 02`
- **Nom** : Design System, Jetons & Composants UI Dual-Surface
- **Objectif** : Implémenter dans le socle CSS et les primitives `app/src/components/ui/` les jetons Y2K Dreamscape, le système `.surface-cosmic` / `.surface-editorial`, les polices locales retenues au `LOT 01` et le style Glossy/Editorial des composants atomiques.
- **Contexte** : `app/src/index.css` contient aujourd’hui des jetons zinc dark-only et ~80 variables héritées (`--rgb-*`, `--c-*`) ; `app/src/components/ui/stat-card.tsx` injecte du CSS en dur ; `app/src/components/ui/card.tsx` et `button.tsx` ont des classes `dark:` ou `zinc` codées en dur.
- **Périmètre** : `app/src/index.css` (jetons sémantiques dual-surface, utilitaires Bubble/Glossy, mise en place polices WOFF2 locales) ; refonte des primitives `app/src/components/ui/` (`button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `textarea.tsx`, `label.tsx`, `dialog.tsx`, `hint.tsx`, `table.tsx`, `stat-card.tsx`) et `app/src/components/shared/segmented.tsx` + `app/src/components/lang-badge.tsx`.
- **Hors périmètre** : Mise en page des onglets, refonte de `App.tsx`, `legacy.js`, `galaxy.tsx`, `map.tsx`.
- **Pages concernées** : Socle transversal (vérifié dans Art Lab + smoke test sur `?demo`).
- **Composants concernés** : Tous les composants de `app/src/components/ui/`, `segmented.tsx`, `lang-badge.tsx`.
- **Dépendances** : `LOT 01` (Go validé).
- **Risques** : Régression sur les classes utilisées par `legacy.css` ; perte de contraste sur l’une des deux surfaces ; alourdissement excessif de `twitch-overlap.html` par les polices.
- **Priorité** : P0 — Bloquant.
- **Complexité** : L (`Sonnet 5.5` medium/high).
- **Critères d’acceptation** : Zéro couleur hex ou `zinc-*` codée en dur dans `ui/` ; suppression de l’injection CSS inline de `stat-card.tsx` ; chaque composant `ui/` fonctionne visuellement dans `.surface-cosmic` ET `.surface-editorial` avec contraste ≥ 4,5:1 ; aucune règle `.legacy` cassée ; poids de `twitch-overlap.html` < 2,3 Mo.
- **Tests** : `npm run build` (`tsc --noEmit` + taille du HTML généré vérifiée) + captures `?artlab` des composants dual-surface + vérification Playwright des focus rings et états hover/disabled.
- **Definition of Done** : PR fusionnée, build OK, Art Lab Component Lab à jour sur les vraies primitives.
- **Fichiers potentiellement concernés** : `app/src/index.css`, `app/index.html`, `app/src/assets/fonts/`, `app/src/components/ui/*`, `app/src/components/shared/segmented.tsx`, `app/src/components/lang-badge.tsx`.
- **Prérequis** : `LOT 01` validé.
- **Livrables** : Socle CSS Dual-Surface + primitives UI Y2K Dreamscape.

---

### LOT 03 — Shell, Navigation, Filtres Legacy & Architecture Mixed
- **ID** : `LOT 03`
- **Nom** : Shell applicatif, Sidebar, Header, Filtres Legacy & Conteneurs Mixed
- **Objectif** : Refondre le cadre permanent (`App.tsx`, `app-sidebar.tsx`, `app-header.tsx`), styliser harmonieusement la barre de filtres legacy (`#filters`, `#period`, `#langSeg`, `#chanSel`) et créer les conteneurs de transition Mixed Background.
- **Contexte** : `app-sidebar.tsx` et `app-header.tsx` utilisent des classes zinc codées en dur (`bg-zinc-900/70`, `bg-zinc-950/60`) et affichent encore « Données anonymisées » (`SUIVI.md` P5 visait les rapports ; l’encart sidebar et landing restent à aligner). Le fil d’Ariane tronque à 1024 px et la barre Période dépasse d’1 px à 320 px (`SUIVI.md` §0).
- **Périmètre** : Nouveau `Logo` Y2K glossy dans `app-sidebar.tsx` ; navigation épurée ; alignement texte « Données pseudonymisées » ; `app-header.tsx` (`StatusPill` glossy, `#btnStart`/`#btnStop` intacts en `id`) ; pont CSS dans `app/src/legacy/legacy.css` pour `#filters`, `#period`, `#langSeg`, `#chanSel` et `#tip` ; correction des débordements 1024 px / 320 px ; composant wrapper de transition Cosmic → Editorial dans `App.tsx`.
- **Hors périmètre** : Contenu interne des 9 onglets (hors wrapper de surface).
- **Pages concernées** : Coque globale sur tous les onglets.
- **Composants concernés** : `App.tsx`, `app/src/components/app-sidebar.tsx`, `app/src/components/app-header.tsx`, `app/src/legacy/legacy.css`, `app/src/components/overview/parts.tsx` (`Section`, `panel`, `Pending`, `Empty`, `ShowMore`, `DataTable` tokens).
- **Dépendances** : `LOT 02`.
- **Risques** : Rupture du ciblage DOM de `legacy.js` (`#dot`, `#btnStart`, `#btnStop`, `#filters`, `#period`, `#langLbl`, `#langSeg`, `#chanSel`, `section#t-*`) ; régression du mode plein écran `body.mapmode` sur la Carte.
- **Priorité** : P0 — Bloquant.
- **Complexité** : M (`Sonnet 5.5` high pour les interactions legacy/DOM).
- **Critères d’acceptation** : `legacy.js` pilote toujours `#dot`, `#btnStart`/`#btnStop`, `#period` et `#langSeg` sans erreur console ; transition fluide Cosmic/Editorial active ; fil d’Ariane lisible à 1024 px et barre Période sans scroll horizontal à 320 px ; `StatusPill` popover lisible et accessible.
- **Tests** : `npm run build`, captures Chrome headless à 1440px, 1024px et 390px sur `?demo` (Vue d’ensemble, Réglages, Carte), test clavier Tab/Échap sur le tiroir mobile et le popover statut.
- **Definition of Done** : Cadre fonctionnel validé sur desktop et mobile, 0 régression sur le pont legacy.
- **Fichiers potentiellement concernés** : `app/src/App.tsx`, `app/src/components/app-sidebar.tsx`, `app/src/components/app-header.tsx`, `app/src/legacy/legacy.css`, `app/src/components/overview/parts.tsx`.
- **Prérequis** : `LOT 02` fusionné.
- **Livrables** : Coque Y2K Dreamscape + filtres legacy unifiés + conteneurs Mixed.

---

### LOT 04 — Identité de Marque, Intro Three.js & Page d’Accueil
- **ID** : `LOT 04`
- **Nom** : Branding, Intro Three.js & Landing Page Y2K Dreamscape
- **Objectif** : Transformer la première impression d’Overlap (Intro + Landing) en vitrine signature Y2K Dreamscape avec typographie Bubble 3D, Soft 3D cosmique et wordmark officiel « Overlap ».
- **Contexte** : `intro.tsx` affiche actuellement « Observer » en Inter simple (l. 630) et `landing.tsx` reprend une mise en page sombre générique avec le texte « Anonyme par construction » (l. 75). `landing-map.tsx` est un SVG plat à 9 cercles.
- **Périmètre** : `intro.tsx` (remplacement « Observer » par révélation Bubble 3D « Overlap », palette Deep Universe / Orbit Purple / Bubble Pink / Dream Cyan / Stardust Gold, respect strict des 4 s et de `prefers-reduced-motion`) ; `landing.tsx` (Hero Dark Cosmic + Bubble 3D `H1`, cartes piliers glossy/Soft 3D, correction « Pseudonymisé par construction ») ; `landing-map.tsx` (orbites lumineuses, reflets Soft 3D sur les planètes, micro-étoiles à 4 branches).
- **Hors périmètre** : Logique des drapeaux `to2-intro-seen` / `to2-landing-seen`, logique de `pickLive()` sur `useOverviewData`.
- **Pages concernées** : Intro + Landing (`?accueil`).
- **Composants concernés** : `app/src/components/intro/intro.tsx`, `app/src/components/landing/landing.tsx`, `app/src/components/landing/landing-map.tsx`.
- **Dépendances** : `LOT 02`, `LOT 03` (et assets/specs wordmark validés en `LOT 01`).
- **Risques** : Saccades WebGL pendant la transition vers la Landing ; texte Bubble illisible sur petit écran ; augmentation du poids JS dans `twitch-overlap.html`.
- **Priorité** : P1 — Haute valeur produit (prospection agences / streamers).
- **Complexité** : M (`Opus 5.5` high pour composition visuelle + `Sonnet 5.5` medium).
- **Critères d’acceptation** : Intro joue en ≤ 4 s, bouton « Passer l’intro » et `Échap` opérationnels ; `prefers-reduced-motion` court-circuite l’intro et stoppe la rotation de `landing-map.tsx` ; 0 donnée inventée sur la Landing (`PRODUCT.md`) ; rendu propre à 1440 px et 390 px.
- **Tests** : `npm run build`, captures Chrome headless sur `?accueil` (avec et sans `prefers-reduced-motion`), test du bouton « Ouvrir le tableau de bord » et du lien Réglages.
- **Definition of Done** : Vitrine validée visuellement, aucune régression sur le chargement du tableau de bord inerte dessous.
- **Fichiers potentiellement concernés** : `app/src/components/intro/intro.tsx`, `app/src/components/landing/landing.tsx`, `app/src/components/landing/landing-map.tsx`.
- **Prérequis** : `LOT 03` fusionné.
- **Livrables** : Intro « Overlap » + Landing Page Y2K Dreamscape.

---

### LOT 05 — Vue d’ensemble (Overview) — Architecture Mixed Cosmic/Editorial
- **ID** : `LOT 05`
- **Nom** : Refonte de la Vue d’ensemble (Mixed Dark Cosmic + Light Editorial)
- **Objectif** : Réorganiser visuellement la page principale en deux actes cohérents : une scène haute Dark Cosmic immersive pour le direct et le pouls, suivie d’une zone basse Light Editorial claire et structurée pour les classements et analyses détaillées.
- **Contexte** : `overview.tsx` enchaîne actuellement plus de 10 sections sombres monolithiques (`Activity`, `DayByDay`, `RaidTicker`, `LiveNow`, `ChannelGrid`, `Recoup`, `LineChart`s, `Participation`, `Phase3Analysis`, `RhythmBlock`, `Extra`).
- **Périmètre** : `overview.tsx` (découpage `.surface-cosmic` / `.surface-editorial`, `JumpNav` adapté au scroll mixte) ; `activity.tsx`, `day-by-day.tsx`, `raid-ticker.tsx`, `live-now.tsx`, `channel-card.tsx` (capsules glossy, liseré et halo couleur de chaîne sur Orbit Surface, barre « Ont écrit pendant ce live » en dégradé) ; `recoup.tsx` (constellation cosmique sur carte dédiée), `phase3-analysis.tsx`, `rhythm.tsx`, `extra` en Light Editorial.
- **Hors périmètre** : Moteur interne de `LineChart` (`LOT 06`), calculs de `legacy.js`.
- **Pages concernées** : `Vue d’ensemble`.
- **Composants concernés** : Tous les fichiers de `app/src/components/overview/` (`overview.tsx`, `activity.tsx`, `day-by-day.tsx`, `live-now.tsx`, `raid-ticker.tsx`, `channel-card.tsx`, `recoup.tsx`, `phase3-analysis.tsx`, `rhythm.tsx`, `parts.tsx` si ajustement mineur).
- **Dépendances** : `LOT 03` et `LOT 06` (pour que `LineChart` et `DataTable` rendent proprement dans la zone Light Editorial).
- **Risques** : Rupture visuelle trop brutale entre la zone sombre et la zone claire ; perte de lisibilité des couleurs de chaîne sur les cartes sombres ; performance de `ChannelCard` à 100 chaînes.
- **Priorité** : P1 — Haute valeur UX (page d’atterrissage quotidienne).
- **Complexité** : L (`Sonnet 5.5` medium/high).
- **Critères d’acceptation** : Toutes les sections existantes et leurs notes explicatives sont préservées ; les états `?demo&raidsbande=0|2|anciens` et `?demo&direct=vide|vieux|arret|local|noapi` fonctionnent ; `ShareButton` et `Extra` (repli persisté en localStorage) intacts.
- **Tests** : `npm run build`, captures Chrome headless `?demo` (et variantes `&raidsbande`, `&direct`) à 1440 px et 390 px, vérification `JumpNav` et clic `[data-open]`.
- **Definition of Done** : Page complète validée sur tous les états démo, zéro régression fonctionnelle.
- **Fichiers potentiellement concernés** : `app/src/components/overview/*`, `app/src/components/share.tsx`.
- **Prérequis** : `LOT 03` et `LOT 06` fusionnés.
- **Livrables** : Vue d’ensemble Mixed Dark Cosmic + Light Editorial.

---

### LOT 06 — Data Visualization, FlowsMap & Carte Galactique
- **ID** : `LOT 06`
- **Nom** : Refonte visuelle des Graphiques, Matrices, FlowsMap & HUD de la Carte
- **Objectif** : Adapter tous les graphiques SVG/Canvas et la Carte galactique à la palette Y2K Dreamscape et au mode Dual-Surface (courbes et barres lisibles aussi bien sur Dark Cosmic que Light Editorial), sans toucher au moteur impératif de `renderMap` dans `legacy.js`.
- **Contexte** : `line-chart.tsx`, `bar-chart.tsx` et `flows-map.tsx` ont des couleurs codées en dur (`ink = { dim: "#868693"... }`, `#868693`, fond sombre). `galaxy.tsx` utilise une bande fixe `#ff6fb5` → `#22d3ee`. `map.tsx` et `menu.tsx` utilisent des classes `bg-zinc-950/90` en dur.
- **Périmètre** : `charts/frame.tsx`, `charts/line-chart.tsx`, `charts/bar-chart.tsx` (lecture dynamique des couleurs via CSS custom properties, tooltips glossy, bascule Graphique/Tableau Dual-Surface) ; `shared/matrix.tsx` (cellules lavande/violet en Editorial, cosmic en sombre) ; `flows/flows-map.tsx` (arcs Cosmic Flow `#75DFF5 → #B65CFF`, contrôles glossy) ; `map/galaxy.tsx` (palette `BAND` alignée Y2K Dreamscape, étoiles 4 branches Stardust Gold) ; `map/map.tsx` & `map/menu.tsx` (HUDs Cosmic Glass glossy, panneau d’aide `MapHelp` et fiche latérale).
- **Hors périmètre** : Algorithme de physique/placement et rendu SVG impératif `renderMap` dans `app/src/legacy/legacy.js` (seules les variables CSS consommées par `legacy.css` pour `.mapn`, `.ml`, `.radar-hud`, `.radar-log` peuvent être ajustées en coordination).
- **Pages concernées** : `Carte`, `Vue d’ensemble`, `Audiences`, `Par chaîne`, `Par jeu`, `Chat`.
- **Composants concernés** : `app/src/components/charts/*`, `app/src/components/shared/matrix.tsx`, `app/src/components/flows/flows-map.tsx`, `app/src/components/map/*`.
- **Dépendances** : `LOT 03`.
- **Risques** : Illisibilité des courbes de chaînes claires sur fond Light Editorial (ex. jaune/cyan clair sur `#FFFFFF` !) ; perte de FPS sur `Galaxy` ; superposition des HUDs sur la Carte à 1024 px.
- **Priorité** : P1 — Bloquant pour `LOT 05`, `LOT 07`, `LOT 08`.
- **Complexité** : L (`Sonnet 5.5` high pour `galaxy.tsx` / `flows-map.tsx` / `map.tsx`).
- **Critères d’acceptation** : Courbes et barres lisibles en `.surface-editorial` (contraste minimal garanti ou fond graphique dédié) ET `.surface-cosmic` ; navigation clavier fléchée des graphiques et vue Tableau préservées ; Carte fluide en mode normal et mode Globe (`G`) ; `MapHelp` et `GameMenu` fonctionnels.
- **Tests** : `npm run build`, captures Chrome headless `?demo=map`, `?demo=map&menu`, `?demo=audiences`, `?demo=channel`, `?demo=game`, test clavier sur `LineChart`/`BarChart`/`FlowsMap`.
- **Definition of Done** : Tous les graphiques et la Carte validés visuellement, zéro erreur WebGL/Canvas.
- **Fichiers potentiellement concernés** : `app/src/components/charts/*`, `app/src/components/shared/matrix.tsx`, `app/src/components/flows/flows-map.tsx`, `app/src/components/map/*`, `app/src/legacy/legacy.css`.
- **Prérequis** : `LOT 03` fusionné.
- **Livrables** : Suite Data Viz Dual-Surface + Carte Galactique Y2K Dreamscape.

---

### LOT 07 — Audiences & Rosters (Espace Agence & Synergies)
- **ID** : `LOT 07`
- **Nom** : Refonte des onglets Audiences et Rosters
- **Objectif** : Sublimer l’onglet `Audiences` (bannière signature « 96 % » en Bubble 3D Dark Cosmic + `FlowsMap` → zone basse Light Editorial) et faire de `Rosters` / `Compare` un poste de travail éditorial clair de qualité agence, aligné sur les exports PDF.
- **Contexte** : `audiences.tsx` porte le chiffre clé « 96 % » qui doit devenir un moment visuel fort. `rosters.tsx` (630 lignes) utilise des composants `Card` génériques et présente un débordement des boutons PDF/CSV à 1024 px (`SUIVI.md` §0).
- **Périmètre** : `audiences/audiences.tsx`, `audiences/commun.tsx`, `audiences/parts.tsx`, `audiences/trajets.tsx` ; `rosters/rosters.tsx` (refonte en Light Editorial, correction débordement PDF/CSV à 1024 px, modales création/ajout de chaînes), `compare/compare.tsx` (comparaison 2–4 chaînes), `rosters/roster-report.ts` + `lib/report.ts` (alignement couleur `#7045FF` si modifié, avec report simultané sur `scripts/rapport-mensuel.mjs`).
- **Hors périmètre** : Formules Net Reach / HyperLogLog / `lib/overlap-days.ts`.
- **Pages concernées** : `Audiences`, `Rosters`.
- **Composants concernés** : `app/src/components/audiences/*`, `app/src/components/rosters/*`, `app/src/components/compare/compare.tsx`, `app/src/lib/report.ts`, `scripts/rapport-mensuel.mjs` (si palette PDF touchée).
- **Dépendances** : `LOT 03`, `LOT 06`.
- **Risques** : Désynchronisation entre `roster-report.ts` et `scripts/rapport-mensuel.mjs` (`CLAUDE.md`) ; régression sur la lecture `localStorage` des rosters (`twitch-overlap-rosters-v2`).
- **Priorité** : P1 — Cœur de valeur agences & streamers.
- **Complexité** : M (`Sonnet 5.5` medium/high).
- **Critères d’acceptation** : Chiffre « 96 % » en typographie Bubble 3D lisible ; boutons PDF/CSV ne débordent plus à 1024 px et 390 px ; toutes les variantes `?demo=audiences` (`&byday=N`, `&byday=non`) et `?demo=rosters` fonctionnent ; aucun écart de données dans les exports CSV/PDF.
- **Tests** : `npm run build`, captures Chrome headless `?demo=audiences` et `?demo=rosters` à 1440 px, 1024 px, 390 px.
- **Definition of Done** : Onglets Audiences et Rosters validés + alignement rapport mensuel vérifié.
- **Fichiers potentiellement concernés** : `app/src/components/audiences/*`, `app/src/components/rosters/*`, `app/src/components/compare/compare.tsx`, `app/src/lib/report.ts`, `scripts/rapport-mensuel.mjs`.
- **Prérequis** : `LOT 03` et `LOT 06` fusionnés.
- **Livrables** : Onglets Audiences (Mixed) et Rosters (Light Editorial) refondus.

---

### LOT 08 — Exploration & Configuration (Par chaîne, Par jeu, Chat, Clip, Réglages)
- **ID** : `LOT 08`
- **Nom** : Refonte des onglets Par chaîne, Par jeu, Chat, Clip et Réglages
- **Objectif** : Déployer la nouvelle identité sur les 5 onglets restants et sur les blocs partagés (`shared/blocks.tsx`), en respectant l’alternance Mixed (`Par chaîne`, `Chat`) et Light Editorial (`Par jeu`, `Clip`, `Réglages`).
- **Contexte** : `blocks.tsx` est partagé par `channel`, `chat` et `clip`. `channel.tsx` contient un toast codé en dur (`bg-green-600`). `settings.tsx` gère les actions sensibles (`legacy.js` : Supabase, recherche Twitch, ajout/retrait jusqu’à 100 chaînes, sauvegarde JSON, resync).
- **Périmètre** :
  - *Sous-lot 08A (Bloquant 08B/08C)* : `app/src/components/shared/blocks.tsx` (`ChannelPicker` pilules glossy, `Hero` Dark Cosmic, `Kpis`, `KindBar`, `Moments`, `Clips`).
  - *Sous-lot 08B* : `channel/*` (bandeau Dark Cosmic + corps Light Editorial pour `live.tsx`, `raids.tsx`, `raid-bilan.tsx`, `universe.tsx`, `history.tsx`, `sticky.tsx`, `more.tsx`, toast sémantique).
  - *Sous-lot 08C* : `chat/chat.tsx` (Podium Soft 3D / Glossy en zone haute + tableaux en Light Editorial) + `clip/clip.tsx` + `game/game.tsx` (Light Editorial).
  - *Sous-lot 08D* : `settings/settings.tsx`, `settings/raid-suggestions.tsx`, `export/export-report.tsx` (Light Editorial clair, formulaires et confirmations destructives irréprochables).
- **Hors périmètre** : Logique `window.saveSupabase`, `window.genToken`, `window.addChanList`, `window.forceFullResync` dans `legacy.js`.
- **Pages concernées** : `Par chaîne`, `Par jeu`, `Chat`, `Clip`, `Réglages`.
- **Composants concernés** : `shared/blocks.tsx`, `channel/*`, `game/*`, `chat/*`, `clip/*`, `settings/*`, `export/*`.
- **Dépendances** : `LOT 03`, `LOT 06`. (08B, 08C et 08D peuvent être parallélisés **après** fusion de 08A car leurs fichiers sont disjoints).
- **Risques** : Régression sur les attributs `data-open`, `data-chat`, `data-clip` lus par `legacy.js` ; mauvaise lisibilité des formulaires Réglages si le contraste des bordures (`--field-edge`) est trop faible sur `#FFFFFF`.
- **Priorité** : P1 — Complétude de l’application.
- **Complexité** : L (découpée en 4 sous-lots séquentiels/parallèles, `Sonnet 5.5` medium).
- **Critères d’acceptation** : Tous les cas `?demo=channel`, `?demo=chat`, `?demo=clip`, `?demo=game`, `?demo=settings&chaines=40` ainsi que les états `&echanges=...`, `&bilan=...`, `&rang=...` rendent sans erreur ; tous les formulaires et confirmations de Réglages fonctionnent.
- **Tests** : `npm run build`, captures Chrome headless sur les 5 onglets et leurs paramètres démo clés.
- **Definition of Done** : 100 % des 9 onglets de l’application convertis au système Y2K Dreamscape.
- **Fichiers potentiellement concernés** : `app/src/components/shared/blocks.tsx`, `app/src/components/channel/*`, `app/src/components/game/*`, `app/src/components/chat/*`, `app/src/components/clip/*`, `app/src/components/settings/*`, `app/src/components/export/*`.
- **Prérequis** : `LOT 06` fusionné (et `08A` avant `08B`/`08C`).
- **Livrables** : Les 5 onglets d’exploration et configuration refondus.

---

### LOT 09 — Illustrations Soft 3D, Finitions Glossy & Motion Design
- **ID** : `LOT 09`
- **Nom** : Assets Soft 3D, Finitions Planètes/Podium & Motion Design
- **Objectif** : Peaufiner les éléments signature Soft 3D (reflets gel des planètes `lib/planet.ts` sans altérer le relief validé des photos, ornements orbitaux/capsules, transitions douces) tout en maîtrisant le budget CPU/GPU et la taille de `twitch-overlap.html`.
- **Contexte** : `SUIVI.md` §0 rappelle que le rendu photo des planètes (`c1`–`c5` en `2.0.15`) a été validé par l’utilisateur (« ne plus toucher au reflet sans demande »). Toute amélioration Soft 3D doit donc être additive (halo/capsules/décors autour ou nouveaux décors de vitrine) ou validée sur prototype dans l’Art Lab.
- **Périmètre** : Décors Soft 3D vectoriels/CSS/Three.js pour Landing, Intro, Podium Chat et en-têtes ; réglages fins de `ChannelAvatar` (liseré/halo Y2K sur `.planet` dans `index.css` sans modifier `coller()` dans `planet.ts` sauf accord explicite) ; audit des animations CSS (zéro `transition-all`, zéro animation de layout).
- **Hors périmètre** : Refonte du script Blender `app/scripts/planetes/planetes.py` sauf décision explicite dans l’Art Lab.
- **Pages concernées** : Intro, Landing, Vue d’ensemble, Audiences, Chat, Carte.
- **Composants concernés** : `app/src/index.css` (`.planet`, keyframes), `app/src/components/landing/*`, `app/src/components/chat/chat.tsx`, `app/src/components/overview/recoup.tsx`.
- **Dépendances** : `LOT 04`, `LOT 05`, `LOT 07`, `LOT 08`.
- **Risques** : Dégradation des FPS sur `MapView` ou sur machines modestes avec trop de `backdrop-blur` ou `box-shadow` animés ; dépassement du budget taille `twitch-overlap.html` (> 2,5 Mo).
- **Priorité** : P2 — Différenciation artistique & finition.
- **Complexité** : M (`Opus 5.5` high pour polish visuel + `Sonnet 5.5` medium).
- **Critères d’acceptation** : Taille de `twitch-overlap.html` ≤ 2,5 Mo ; aucune utilisation de `transition-all` ; 100 % des animations respectent `prefers-reduced-motion: reduce` ; les photos des planètes restent nettes et non brûlées.
- **Tests** : Grep automatisé sur `transition-all`, vérification taille build, captures Chrome headless normal + `prefers-reduced-motion: reduce`.
- **Definition of Done** : Finitions validées par l’utilisateur sur captures comparatives.
- **Fichiers potentiellement concernés** : `app/src/index.css`, `app/src/components/landing/*`, `app/src/components/chat/chat.tsx`, `app/src/components/overview/recoup.tsx`.
- **Prérequis** : Lots fonctionnels UI (`04` à `08`) terminés.
- **Livrables** : Couche motion & Soft 3D polie et performante.

---

### LOT 10 — Responsive, Accessibilité WCAG AA, QA Finale & Documentation
- **ID** : `LOT 10`
- **Nom** : Responsive, Accessibilité, QA exhaustive & Stabilisation
- **Objectif** : Auditer et stabiliser l’ensemble de l’application refondue (1440 px, 1024 px, 390 px, 320 px), garantir la conformité WCAG AA sur les deux thèmes, valider l’ouverture hors-ligne `file://` et Docker, puis actualiser la documentation officielle.
- **Contexte** : L’application n’a pas de suite de tests automatisés (`CLAUDE.md`) ; la qualité finale repose sur `tsc --noEmit`, `vite build`, `scripts/audit-projet.mjs` et des passes de captures/interactions Playwright & Chrome headless.
- **Périmètre** : Corrections CSS/responsive issues des tests croisés ; vérification contraste AA sur `.surface-cosmic` et `.surface-editorial` ; vérification navigation clavier complète ; test d’ouverture de `twitch-overlap.html` en `file://` ; mise à jour finale de `DESIGN.md` (bascule officielle vers Y2K Dreamscape), `CHANGELOG.md`, `app/package.json` (version), `UI_REDESIGN_STATUS.md`, et vérification `scripts/audit-projet.mjs`.
- **Hors périmètre** : Nouvelles fonctionnalités analytiques ou modifications SQL.
- **Pages concernées** : Toutes (9 onglets + Intro + Landing).
- **Composants concernés** : Correctifs transversaux ciblés selon les constats QA.
- **Dépendances** : `LOT 09`.
- **Risques** : Cas limites de données vides, longues chaînes, ou mode local sans API non couverts par `?demo` standard.
- **Priorité** : P0 — Obligatoire avant clôture du programme de refonte.
- **Complexité** : M (`Sonnet 5.5` high + `Haiku 5.5` medium pour doc).
- **Critères d’acceptation** : Toutes les cases de `UI_REDESIGN_ACCEPTANCE.md` sont vertes ; `tsc --noEmit` et `npm run build` passent avec 0 erreur ; `twitch-overlap.html` s’ouvre proprement en `file://` sans requête réseau externe (hors API Twitch/Supabase configurées) ; `scripts/audit-projet.mjs` propre.
- **Tests** : Matrice complète de captures (`1440x1000`, `1024x768`, `390x844`, `320x640`) sur tous les onglets `?demo`, parcours Playwright clics/modales/popovers/graphiques, test ouverture `file://`.
- **Definition of Done** : Version livrée et numérotée dans `app/package.json` + `CHANGELOG.md`, programme marqué « Terminé » dans `UI_REDESIGN_STATUS.md` et `SUIVI.md`.
- **Fichiers potentiellement concernés** : `app/src/*` (correctifs ciblés), `DESIGN.md`, `CHANGELOG.md`, `SUIVI.md`, `app/package.json`, `UI_REDESIGN_STATUS.md`.
- **Prérequis** : `LOT 09` fusionné.
- **Livrables** : Application Y2K Dreamscape stabilisée, documentée et prête à l’emploi.
