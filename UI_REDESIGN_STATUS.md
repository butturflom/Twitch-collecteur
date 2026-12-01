# État de la Refonte UI — OVERLAP : Y2K DREAMSCAPE

> **Dernière mise à jour** : 30/11/2026 (`LOT 01` livré, commit `745c002` ; en attente du Go/No-Go).
> **Suivi global du dépôt (backend, collecteur, P1–P7)** : Voir `SUIVI.md`. Ce document suit exclusivement l’avancement du programme de refonte visuelle **Y2K Dreamscape**.

---

## 1. Tableau de Bord des Chantiers

| Lot | Nom | Priorité | Statut | Dépendances | Remarque |
|---|---|---|---|---|---|
| `LOT 00` | Audit complet, gouvernance & captures baseline | P0 (Bloquant) | **En cours (Docs créées, baseline à capturer)** | — | Documentation de pilotage livrée ; reste la capture Chrome baseline `?demo` avant premier code |
| `LOT 01` | Overlap Art Lab & Validation DA | P0 (Bloquant) | **Livré le 30/11 (`745c002`), Go/No-Go à faire** | `LOT 00` | `?artlab` en développement seulement, aucun poids dans `twitch-overlap.html` (classes Tailwind produites par `art-lab.css`). Le Dashboard Preview utilise des données fixes, pas `dev/demo.ts`. Porte Go/No-Go humaine obligatoire avant toute touche aux écrans de prod |
| `LOT 02` | Design System, Jetons & Primitives Dual-Surface | P0 (Bloquant) | À faire | `LOT 01` | Socle `.surface-cosmic` / `.surface-editorial` + polices locales |
| `LOT 03` | Shell, Navigation, Filtres Legacy & Mixed | P0 (Bloquant) | À faire | `LOT 02` | Corrige aussi le breadcrumb 1024 px et la barre Période 320 px |
| `LOT 04` | Branding, Intro Three.js & Landing Page | P1 | À faire | `LOT 03` | Parallélisable avec `LOT 06` après `LOT 03` |
| `LOT 06` | Data Visualization, FlowsMap & Carte Galactique | P1 | À faire | `LOT 03` | Débloque les graphiques de `LOT 05`, `LOT 07` et `LOT 08` |
| `LOT 05` | Vue d’ensemble (Overview) Mixed | P1 | À faire | `LOT 03`, `LOT 06` | — |
| `LOT 07` | Audiences & Rosters | P1 | À faire | `LOT 03`, `LOT 06` | Parallélisable avec `LOT 05` ; corrige débordement PDF/CSV 1024 px |
| `LOT 08` | Exploration & Configuration (5 onglets + `blocks.tsx`) | P1 | À faire | `LOT 03`, `LOT 06` | Découpé en 08A (`blocks.tsx`) puis 08B / 08C / 08D parallélisables |
| `LOT 09` | Assets Soft 3D, Finitions Glossy & Motion | P2 | À faire | `LOT 04`–`08` | Contrôle strict taille `twitch-overlap.html` ≤ 2,5 Mo |
| `LOT 10` | Responsive, WCAG AA, QA & Bascule Docs | P0 (Clôture) | À faire | `LOT 09` | Bascule officielle de `DESIGN.md` vers Y2K Dreamscape |

---

## 2. État Réel Constaté de l’Existant (`LOT 00`, 30/11/2026)

### Architecture technique vérifiée
- **Frontend** : `app/` sur React `19.3.1`, TypeScript `7.0.2`, Vite `8.3.8`, Tailwind CSS `v4.3.5`, Radix UI `1.8.1`, Lucide `1.76.0`, Three.js `0.187.0` (imports ciblés, sans R3F).
- **Packaging critique** : `vite-plugin-singlefile` `2.3.4` + `app/scripts/publier.mjs` compile tout en un fichier autonome `twitch-overlap.html` (~1,87 Mo) ouvert en `file://` ou via `app/server.js` (Docker port `9500`).
- **Pont Legacy** : `app/src/legacy/legacy.js` (2 702 lignes) porte les données, l’API Supabase/local et le moteur SVG impératif `renderMap()`. React écoute les `CustomEvent('legacy:*')` via `app/src/legacy/bridge.ts` (`useSyncExternalStore`).
- **Assets 3D & Polices actuels** : 5 formes Blender low-poly (`app/src/assets/planetes/`), compositeur canvas `app/src/lib/planet.ts`, polices locales `inter-latin.woff2` et `jetbrains-mono-latin.woff2` (`app/src/assets/fonts/`).
- **Mode démo** : `app/src/dev/demo.ts` (736 lignes), chargé uniquement si `import.meta.env.DEV` et `?demo` dans `app/src/main.tsx`.

### État de travail courant du dépôt (constaté via `git status -sb`)
- Modifications non commitées déjà présentes sur `main` avant démarrage de la refonte (issues des chantiers P5/antérieurs — **à ne pas écraser**) : `SUIVI.md`, `app/package.json`, `app/src/lib/report.ts`, `package.json`, `scripts/rapport-mensuel.mjs`, et fichiers `test_*.mjs` non suivis.
- Script `scripts/audit-projet.mjs` : échoue sous PowerShell si `git` n’est pas résolu par `spawnSync('git')` sans `.exe`/shell dans le contexte Node courant (à noter lors des vérifications).

### Dettes et défauts visuels inventoriés à traiter pendant la refonte
1. **Identité monolithique « SaaS sombre »** (`app/src/index.css` l. 285) : palette zinc + violet unique `#8b7cff`, sans typographie expressive ni univers clair éditorial.
2. **Dette CSS de `app/src/index.css` et `app/src/components/ui/stat-card.tsx`** : ~80 variables brutes `--rgb-*` / `--c-*` héritées, injection JS de `<style id="chatcn-stat-card">`, et classes `bg-zinc-*` / `text-zinc-*` codées en dur dans `app-sidebar.tsx`, `app-header.tsx`, `map.tsx`, `overview.tsx`.
3. **Couleurs codées en dur dans les graphiques** : `ink` dans `line-chart.tsx`, `#868693` dans `bar-chart.tsx`, `BAND` dans `galaxy.tsx`, toast `bg-green-600` dans `channel.tsx`.
4. **Filtres legacy hors design system React** : `#filters`, `#period`, `#langSeg`, `#chanSel` vivent dans `app/src/legacy/legacy-markup.html` et `app/src/legacy/legacy.css`.
5. **Défauts responsive & libellés déjà notés (`SUIVI.md` §0)** : fil d’Ariane tronqué à 1024 px, barre Période +1 px à 320 px, boutons PDF/CSV Rosters à 1024 px, mention « Données anonymisées » au lieu de « pseudonymisées » dans `app-sidebar.tsx` et `landing.tsx`, titre « Observer » au lieu de « Overlap » dans `intro.tsx`.

---

## 3. Décisions en Attente (Porte `LOT 01`)

Aucune modification de production n’est autorisée avant que l’utilisateur ait validé dans l’**Overlap Art Lab (`LOT 01`)** :
1. Le rendu final du wordmark Bubble 3D « Overlap » et la police display locale retenue.
2. Le choix de police fonctionnelle (`Plus Jakarta Sans` vs conservation d’`Inter`) au regard du poids dans `twitch-overlap.html`.
3. Le style de transition visuelle entre **Dark Cosmic** et **Light Editorial** sur les pages mixtes (`Vue d’ensemble`, `Audiences`, `Par chaîne`, `Chat`).
4. Le dosage des reflets Glossy sur les boutons, cartes et planètes.
