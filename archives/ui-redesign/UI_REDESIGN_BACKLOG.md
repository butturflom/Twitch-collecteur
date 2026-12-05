# Backlog de Refonte — OVERLAP : Y2K DREAMSCAPE

> **Usage pour l’agent de développement (Claude Code / `orchestrateur`)** :
> - Travailler **un chantier (LOT) à la fois**, dans un worktree isolé (`.claude/agents/orchestrateur.md`).
> - Lire `CLAUDE.md`, `app/CLAUDE.md`, `ART_DIRECTION.md` et `UI_DESIGN_SYSTEM.md` avant de coder.
> - Ne jamais modifier `collecteur.mjs`, `schema.sql`, `app/src/legacy/legacy.js` (logique/calculs/moteur Carte) ni éditer `twitch-overlap.html` à la main.

---

## Légende Priorité & Modèle recommandé (`SUIVI.md` §7)
- **P0** : Bloquant pour la suite du programme.
- **P1** : Prioritaire (impact fort produit/UX).
- **P2** : Finition / polish / différable sans bloquer l’usage.
- **Modèle** : `Opus 5.5 (high)` pour les choix de design/compositions ; `Sonnet 5.5 (high)` pour les zones couplées au legacy (`legacy.css`, `App.tsx`, `galaxy.tsx`, `map.tsx`) ; `Sonnet 5.5 (medium)` pour les écrans React cadrés.

---

## LOT 00 — Audit, Gouvernance & Baseline
- [x] **T00.1** (P0) — Audit complet architecture, UI/UX, fonctionnel, graphique et dette technique.
- [x] **T00.2** (P0) — Rédaction des 6 documents de pilotage (`ART_DIRECTION.md`, `UI_DESIGN_SYSTEM.md`, `UI_REDESIGN_ROADMAP.md`, `UI_REDESIGN_STATUS.md`, `UI_REDESIGN_BACKLOG.md`, `UI_REDESIGN_ACCEPTANCE.md`).
- [ ] **T00.3** (P0, `Haiku 5.5` low) — Vérifier `npm run build` initial dans `app/` et prendre les captures Chrome headless baseline de `?demo` (9 onglets + `?accueil`) dans un dossier hors repo ou temporaire (jamais commité).

---

## LOT 01 — Overlap Art Lab (`?artlab`) — *Livré le 30/11 (`745c002`), Go/No-Go à faire*
- [x] **T01.1** (P0, `Sonnet 5.5` medium) — Ajouter le routage dev-only `?artlab` dans `app/src/main.tsx` (derrière `import.meta.env.DEV`, sur le modèle de `app/src/dev/demo.ts`), avec shell de navigation interne dans `app/src/dev/art-lab/`.
- [x] **T01.2** (P0, `Opus 5.5` high) — Construire le **Typography Lab** : 2–3 variantes de wordmark SVG Bubble 3D « Overlap », test de police display arrondie locale + `Plus Jakarta Sans` vs `Inter` + `JetBrains Mono`, tests sur fonds Dark Cosmic et Light Editorial.
- [x] **T01.3** (P0, `Sonnet 5.5` medium) — Construire le **Color & Contrast Lab** : affichage des 6 accents, 4 couleurs Dark Cosmic, 4 couleurs Light Editorial, 4 dégradés, avec calcul JS automatique des ratios WCAG AA.
- [x] **T01.4** (P0, `Opus 5.5` high) — Construire le **3D & Glossy Asset Lab** : sphères Soft 3D, capsules, étoiles à 4 branches, podium Emotes 3D, test de vernis glossy autour de `app/src/lib/planet.ts` (sans toucher aux fichiers de prod).
- [x] **T01.5** (P0, `Sonnet 5.5` medium) — Construire le **Dual-Surface Component Lab**, la **Light/Dark Transition Preview** et le **Dashboard Preview** alimenté par `app/src/dev/demo.ts`. *Livré avec des données fixes : le branchement sur `demo.ts` reste à faire.*
- [ ] **T01.6** (P0, Humain) — Revue visuelle par captures Chrome de `?artlab` et décision **Go/No-Go** consignée dans `UI_REDESIGN_STATUS.md`.

---

## LOT 02 — Design System & Primitives Dual-Surface
- [ ] **T02.1** (P0, `Sonnet 5.5` medium) — Embarquer les polices WOFF2 retenues au `LOT 01` dans `app/src/assets/fonts/` (`unicode-range` latin) et mettre à jour `@font-face` dans `app/src/index.css`.
- [ ] **T02.2** (P0, `Sonnet 5.5` high) — Refactoriser `app/src/index.css` : déclarer la palette Y2K Dreamscape, les dégradés, les scopes `.surface-cosmic` et `.surface-editorial`, les utilitaires `.gloss-primary`, `.bubble-display`, et isoler les anciens alias `.legacy`.
- [ ] **T02.3** (P0, `Sonnet 5.5` medium) — Refondre `app/src/components/ui/button.tsx`, `badge.tsx`, `input.tsx`, `textarea.tsx`, `label.tsx`, `dialog.tsx`, `hint.tsx` (suppression des couleurs codées en dur `dark:`/`zinc`, ajout du fini glossy sur `default`, focus `--brand-orbit`).
- [ ] **T02.4** (P0, `Sonnet 5.5` medium) — Refondre `app/src/components/ui/card.tsx`, `table.tsx`, `stat-card.tsx` (supprimer l’injection `<style id="chatcn-stat-card">` au profit des jetons CSS), `app/src/components/shared/segmented.tsx` et `app/src/components/lang-badge.tsx`.
- [ ] **T02.5** (P0, `Sonnet 5.5` low) — Mettre à jour `app/index.html` (retrait de `class="dark"` figé si géré par scopes de surface) et vérifier que `app/src/dev/art-lab/` consomme bien les vraies primitives.

---

## LOT 03 — Shell, Navigation, Filtres Legacy & Conteneurs Mixed
- [ ] **T03.1** (P0, `Sonnet 5.5` medium) — Refondre `app/src/components/app-sidebar.tsx` : nouveau logo glossy Y2K, suppression des `bg-zinc-*` / `text-zinc-*`, correction « Données pseudonymisées », tiroir mobile fluide.
- [ ] **T03.2** (P0, `Sonnet 5.5` high) — Refondre `app/src/components/app-header.tsx` : `StatusPill` glossy, correction troncature du fil d’Ariane à 1024 px, préservation stricte des IDs `#dot`, `#btnStart`, `#btnStop`.
- [ ] **T03.3** (P0, `Sonnet 5.5` high) — Harmoniser dans `app/src/legacy/legacy.css` les contrôles hérités `#filters`, `#period`, `#langSeg`, `#chanSel` et `#tip` avec les nouveaux jetons (et corriger le débordement de 1 px de `#period` à 320 px), sans modifier `app/src/legacy/legacy-markup.html` structurellement.
- [ ] **T03.4** (P0, `Sonnet 5.5` medium) — Structurer `app/src/App.tsx` et `app/src/components/overview/parts.tsx` (`Section`, `panel`, `Pending`, `Empty`, `ShowMore`, `DataTable`, `heat`, `heatFill`) pour le système Dual-Surface et la transition Cosmic → Editorial.

---

## LOT 04 — Branding, Intro Three.js & Landing Page *(parallélisable avec `LOT 06`)*
- [ ] **T04.1** (P1, `Opus 5.5` high) — Refondre `app/src/components/intro/intro.tsx` : palette Deep Universe / Orbit / Bubble Pink / Cyan / Gold, remplacement du titre « Observer » par « Overlap » en Bubble 3D, respect des 4 s et `prefers-reduced-motion`.
- [ ] **T04.2** (P1, `Opus 5.5` high) — Refondre `app/src/components/landing/landing.tsx` et `app/src/components/landing/landing-map.tsx` : Hero Dark Cosmic + H1 Bubble 3D, orbites/planètes Soft 3D, cartes piliers glossy, correction « Pseudonymisé par construction ».

---

## LOT 06 — Data Visualization, FlowsMap & Carte Galactique *(débloque `LOT 05`/`07`/`08`)*
- [ ] **T06.1** (P1, `Sonnet 5.5` high) — Adapter `app/src/components/charts/frame.tsx`, `line-chart.tsx` et `bar-chart.tsx` : remplacer les couleurs en dur (`ink`, `#868693`) par des jetons CSS réactifs au thème `.surface-cosmic` / `.surface-editorial`, tooltips glossy, contraste des courbes claires sur fond blanc garanti.
- [ ] **T06.2** (P1, `Sonnet 5.5` medium) — Refondre `app/src/components/shared/matrix.tsx` et `app/src/components/flows/flows-map.tsx` (arcs Cosmic Flow `#75DFF5 → #B65CFF`, contrôles lecture/jour glossy).
- [ ] **T06.3** (P1, `Sonnet 5.5` high) — Aligner `app/src/components/map/galaxy.tsx` (`BAND` vers Y2K Dreamscape, étoiles Stardust Gold), `app/src/components/map/map.tsx` et `app/src/components/map/menu.tsx` (HUDs Cosmic Glass glossy, `MapHelp` et fiche chaîne), tout en laissant intact le moteur impératif dans `app/src/legacy/legacy.js`.

---

## LOT 05 — Vue d’ensemble (Overview) Mixed
- [ ] **T05.1** (P1, `Sonnet 5.5` medium) — Découper `app/src/components/overview/overview.tsx` en zone haute `.surface-cosmic` et zone basse `.surface-editorial` avec transition validée au `LOT 01` et `JumpNav` mis à jour.
- [ ] **T05.2** (P1, `Sonnet 5.5` medium) — Refondre `activity.tsx`, `day-by-day.tsx`, `live-now.tsx`, `raid-ticker.tsx` et `channel-card.tsx` dans `app/src/components/overview/` (esthétique Dark Cosmic + glossy, `data-open` préservé).
- [ ] **T05.3** (P1, `Sonnet 5.5` medium) — Refondre `recoup.tsx`, `phase3-analysis.tsx`, `rhythm.tsx` et `app/src/components/share.tsx` pour l’écosystème Light Editorial (constellation mise en valeur, tables nettes).

---

## LOT 07 — Audiences & Rosters *(parallélisable avec `LOT 05` après `LOT 06`)*
- [ ] **T07.1** (P1, `Opus 5.5` high) — Refondre `app/src/components/audiences/audiences.tsx`, `commun.tsx`, `parts.tsx`, `trajets.tsx` : chiffre signature « 96 % » en Bubble 3D Dark Cosmic + `FlowsMap` en haut, tables et matrice en Light Editorial en bas.
- [ ] **T07.2** (P1, `Sonnet 5.5` medium) — Refondre `app/src/components/rosters/rosters.tsx` et `app/src/components/compare/compare.tsx` en Light Editorial ; corriger le débordement des boutons PDF/CSV à 1024 px (`SUIVI.md` §0).
- [ ] **T07.3** (P1, `Sonnet 5.5` medium) — Si les accents PDF évoluent, aligner simultanément `app/src/components/rosters/roster-report.ts`, `app/src/lib/report.ts` et `scripts/rapport-mensuel.mjs` (`CLAUDE.md`).

---

## LOT 08 — Exploration & Configuration (4 sous-lots ordonnés)
- [ ] **T08.A** (P1, `Sonnet 5.5` medium — *d’abord*) — Refondre `app/src/components/shared/blocks.tsx` (`ChannelPicker` pilules glossy, `Hero` Dark Cosmic avec liseré couleur de chaîne, `Kpis`, `KindBar`, `Moments`, `Clips`).
- [ ] **T08.B** (P1, `Sonnet 5.5` medium — *après 08A*) — Refondre `app/src/components/channel/` (`channel.tsx`, `live.tsx`, `raids.tsx`, `raid-bilan.tsx`, `universe.tsx`, `history.tsx`, `sticky.tsx`, `more.tsx`) et remplacer le toast `bg-green-600` par un jeton sémantique.
- [ ] **T08.C** (P1, `Sonnet 5.5` medium — *après 08A, parallèle à 08B*) — Refondre `app/src/components/chat/chat.tsx` (Podium Soft 3D / Glossy + tables Editorial), `app/src/components/clip/clip.tsx` et `app/src/components/game/game.tsx`.
- [ ] **T08.D** (P1, `Sonnet 5.5` medium — *après `LOT 06`, parallèle à 08B/08C*) — Refondre `app/src/components/settings/settings.tsx`, `raid-suggestions.tsx` et `app/src/components/export/export-report.tsx` en Light Editorial haute lisibilité.

---

## LOT 09 — Soft 3D Assets, Motion & Budget Performance
- [ ] **T09.1** (P2, `Opus 5.5` high) — Enrichir les décors Soft 3D (capsules, sphères, étincelles, podium Chat, orbite Landing) sans casser les reflets photo validés de `app/src/lib/planet.ts`.
- [ ] **T09.2** (P2, `Sonnet 5.5` medium) — Audit CSS global (`app/src/index.css` et TSX) : éliminer tout `transition-all`, vérifier que toutes les animations nommées respectent `prefers-reduced-motion: reduce`, contrôler le poids de `twitch-overlap.html` (≤ 2,5 Mo).

---

## LOT 10 — Responsive, Accessibilité, QA & Clôture
- [ ] **T10.1** (P0, `Sonnet 5.5` high) — Campagne complète Chrome headless (`1440x1000`, `1024x768`, `390x844`, `320x640`) sur tous les `?demo` + `?accueil`, et interactions Playwright (modales, popovers, tri/dépliage, clavier graphiques/Carte).
- [ ] **T10.2** (P0, `Sonnet 5.5` medium) — Vérification WCAG AA (contraste ≥ 4,5:1) sur les deux univers, test ouverture `twitch-overlap.html` en `file://` hors-ligne, nettoyage des résidus éventuels dans `app/src/dev/art-lab/`.
- [ ] **T10.3** (P0, `Haiku 5.5` medium) — Basculer `DESIGN.md` vers Y2K Dreamscape, incrémenter `app/package.json`, mettre à jour `CHANGELOG.md`, `SUIVI.md` et `UI_REDESIGN_STATUS.md`, exécuter `scripts/audit-projet.mjs`.
