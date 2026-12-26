# UI Design System — OVERLAP : Y2K DREAMSCAPE

> **Historique depuis le 09/12/2026** : Y2K DREAMSCAPE est retirée en entier (décision D9-15, `SUIVI.md` §4). Deep Space, qui l'a remplacée, l'a été à son tour : la référence visuelle est `DESIGN.md`, Partie I (« Playful Intelligence », version C). Ce document ne fait plus foi ; il est gardé pour mémoire.

> **Statut du document** : Architecture technique cible du Design System (`LOT 01` → `LOT 02`).
> **Référence de l’existant** : Tant que le `LOT 02` n’est pas fusionné, les jetons actifs dans le code restent ceux de `app/src/index.css` documentés par `DESIGN.md`. Ce document spécifie la refonte des jetons, des composants et des règles d’implémentation dans `app/`.

---

## 1. Principes d’Architecture CSS (Tailwind v4 + Dual Surface)

Overlap utilise **Tailwind CSS v4** (`@tailwindcss/vite`, `@theme inline` dans `app/src/index.css`) compilé dans un fichier HTML unique via `vite-plugin-singlefile`.

### Stratégie « Dual-Surface Scope » (Dark Cosmic & Light Editorial)
Au lieu de dupliquer chaque composant en variante `dark` et `light`, tous les composants lisent des **jetons sémantiques de surface** redéfinis par des classes de contexte :

- `.surface-cosmic` : applique les variables Dark Cosmic (`#090914`, `#171426`, `#261C3C`, `#393348`, texte `#F7F5FC`, bordures translucides lumineuses, lueurs nebula).
- `.surface-editorial` : applique les variables Light Editorial (`#F7F5FC`, `#FFFFFF`, `#EEEAF6`, `#E5DFF2`, texte `#171426`, secondaire `#4E4663`, bordures lavande, ombres douces colorées).

> **Règle absolue** : Aucun composant UI (`Button`, `Card`, `DataTable`, `ChartFrame`, `StatCard`, `Segmented`, `Badge`) ne doit coder en dur `bg-zinc-*`, `text-zinc-*` ou des couleurs hexadécimales. Tout passe par les jetons sémantiques exposés via `@theme inline`.

---

## 2. Table des Jetons Sémantiques Cibles

### A. Jetons de marque & dégradés (invariants quel que soit le fond)
| Jeton CSS | Valeur | Rôle |
|---|---|---|
| `--brand-orbit` | `#7045FF` | Orbit Purple — accent primaire, focus, série 1 |
| `--brand-nebula` | `#B65CFF` | Nebula Purple — accent secondaire, hover glow |
| `--brand-pink` | `#F17BD7` | Bubble Pink — accent Y2K, highlight glossy |
| `--brand-cyan` | `#75DFF5` | Dream Cyan — accent lumineux froid, série 2 (cosmic) |
| `--brand-gold` | `#FFE08A` | Stardust Gold — étoiles de carte, rang 1, éclats |
| `--brand-coral` | `#FF8DAD` | Candy Coral — accent chaud Y2K |
| `--grad-nebula` | `linear-gradient(135deg, #7045FF 0%, #B65CFF 50%, #F17BD7 100%)` | Nebula Dream |
| `--grad-cosmic` | `linear-gradient(135deg, #75DFF5 0%, #B65CFF 100%)` | Cosmic Flow |
| `--grad-candy` | `linear-gradient(135deg, #F17BD7 0%, #FF8DAD 50%, #FFE08A 100%)` | Candy Orbit |
| `--grad-universe` | `linear-gradient(160deg, #261C3C 0%, #7045FF 52%, #090914 100%)` | Deep Universe |

### B. Jetons contextuels (adaptés entre `.surface-cosmic` et `.surface-editorial`)

| Jeton sémantique | Valeur `.surface-cosmic` | Valeur `.surface-editorial` | Contraste & notes |
|---|---|---|---|
| `--surface-canvas` | `#090914` / `#171426` | `#F7F5FC` | Fond de zone (Cosmic Black / Deep Space vs Dream White) |
| `--surface-card` | `rgba(38, 28, 60, 0.78)` | `#FFFFFF` | Panneaux, cartes, tableaux (Orbit Surface vs Pure White) |
| `--surface-subtle` | `rgba(23, 20, 38, 0.85)` | `#EEEAF6` | Gouttières segmentées, en-têtes de tableaux (Soft Lavender) |
| `--surface-elevated` | `#2F2449` | `#FFFFFF` | Popovers, infobulles, option active d’un contrôle segmenté |
| `--ink-primary` | `#F7F5FC` | `#171426` | Texte principal et grands chiffres (contraste > 13:1) |
| `--ink-secondary` | `#C8C0DF` | `#47405C` | Texte secondaire, descriptions (contraste ≥ 7:1) |
| `--ink-muted` | `#9F96BA` | `#5F5778` | Notes méthodologiques, en-têtes, libellés discrets (**vérifié ≥ 4,5:1**) |
| `--border-hairline` | `rgba(182, 92, 255, 0.18)` / `#393348` | `#E5DFF2` | Bordures de panneaux et séparateurs |
| `--border-strong` | `rgba(241, 123, 215, 0.38)` | `#CFC5E6` | Survol de carte cliquable, bordure de champ |
| `--primary-action` | `#7045FF` (avec gloss supérieur) | `#5D34E6` (assombri pour texte `#FFFFFF` ≥ 4,5:1) | Bouton principal |
| `--primary-text` | `#C8B5FF` | `#5B30E5` | Liens « VOD », « Clip », survol de chaîne |
| `--signal-green` | `#4CE09A` | `#12804C` | Tendances positives (AA sur les deux fonds) |
| `--signal-amber` | `#FFE08A` | `#996500` | Alertes modérées (AA sur les deux fonds) |
| `--signal-red` | `#FF7384` | `#C92A3E` | Erreurs / variations négatives (AA sur les deux fonds) |
| `--live-red` | `#FF4757` | `#E0283A` | Réservé exclusivement à l’état « Live » |
| `--chart-grid` | `rgba(229, 223, 242, 0.08)` | `rgba(57, 51, 72, 0.09)` | Lignes horizontales SVG (`LineChart`, `BarChart`) |

> **Correction de dette technique incluse dans `LOT 02`** : Les ~80 variables brutes `--white-N`, `--black-N`, `--rgb-*` et `--c-*` de `app/src/index.css` ainsi que les styles `--chatcn-*` injectés en JS dans `app/src/components/ui/stat-card.tsx` seront progressivement unifiés derrière ces jetons sémantiques, en conservant un alias de compatibilité `.legacy` tant que `app/src/legacy/legacy.css` est actif.

---

## 3. Matériaux, Rayons & Profondeur (Glossy + Soft 3D + Editorial)

### Rayons de courbure (plus organiques que l’actuel 10–14 px, sans excès)
- `--radius-panel` : `20px` (panneaux majeurs, cartes de chaîne, conteneurs de graphiques).
- `--radius-card-sm` : `14px` (cellules de métriques internes, popovers, modales).
- `--radius-control` : `12px` (boutons secondaires, champs de saisie, items de navigation).
- `--radius-pill` : `9999px` (boutons principaux glossy, `ChannelPicker`, badges, `JumpNav`).

### Vocabulaire d’élévation et effets Glossy
1. **Glossy Gel (actions primaires, pilules actives, podium)** :
   - Dégradé `--grad-nebula` ou `--brand-orbit` → `--brand-nebula`.
   - Arête spéculaire interne en haut (`inset 0 1.5px 0 rgba(255,255,255,0.45)`, `inset 0 -2px 4px rgba(23,20,38,0.22)`).
   - Ombre portée teintée douce (`0 10px 24px -8px rgba(112, 69, 255, 0.45)`).
2. **Cosmic Glass (HUDs de la Carte, Sidebar cosmique, Popovers sombres)** :
   - Fond translucide `Orbit Surface` (75–85 %), `backdrop-filter: blur(18px) saturate(1.4)`.
   - Bordure `1px` lumineuse (mélange Nebula Border + lueur violet/rose subtile).
   - Réservé au cadre flottant et aux surcouches (jamais sur le corps des tableaux).
3. **Editorial Soft Elevation (cartes et tables en `.surface-editorial`)** :
   - Fond `#FFFFFF` pur, bordure `1px` `#E5DFF2`, ombre diffuse lavande très douce (`0 8px 28px -12px rgba(38, 28, 60, 0.08)`), zéro flou coûteux.

---

## 4. Spécification des Composants Clés

| Composant / Fichier source | Évolution Y2K Dreamscape | Contraintes techniques & compatibilité |
|---|---|---|
| **Logo & Brand Wordmark** (`app-sidebar.tsx`, `landing.tsx`, « intro.tsx » (retiré en 2.1.0)) | Nouveau wordmark SVG Bubble 3D « Overlap » + icône orbitale glossy remplaçant les 2 cercles plats actuels | Zéro asset externe ; l’icône `twitch-overlap.ico` à la racine reste inchangée (`PRODUCT.md`) |
| **Buttons** (`app/src/components/ui/button.tsx`) | Variant `default` : pilule/arrondi glossy Nebula Dream ; `secondary` : surface douce + bordure ; `ghost` : épuré ; anneau focus `--brand-orbit` | Garder `#btnStart` et `#btnStop` avec leurs `id` exacts pour `app/src/legacy/legacy.js` |
| **Segmented & Filtres Legacy** (`shared/segmented.tsx`, `legacy-markup.html`, `legacy.css`) | Gouttière en pilule (`Soft Lavender` en clair / `Deep Space` en sombre), option active en relief glossy doux | `#filters`, `#period`, `#langLbl`, `#langSeg`, `#chanSel` dans `app/src/legacy/legacy-markup.html` doivent conserver leurs `id` et `data-p` |
| **StatCard & StatCardGroup** (`ui/stat-card.tsx`, `shared/blocks.tsx`) | Supprimer l’injection `<style id="chatcn-stat-card">` ; adopter les jetons sémantiques + mini-sparklines en gradient `--grad-nebula` / `--grad-cosmic` | Préserver la règle « groupe à filets » (`StatCardGroup`) sans cartes imbriquées |
| **DataTable & Matrix** (`overview/parts.tsx`, `ui/table.tsx`, `shared/matrix.tsx`) | Surfaces Light Editorial par défaut (`#FFFFFF`, en-têtes `#EEEAF6`, survol lavande doux) ; barre de chaleur `heat()` en dégradé Orbit → Bubble Pink ; `heatFill()` gradué lisiblement | Conserver `useScrollCue` (`app/src/lib/scroll-cue.ts`) et le sticky first-column mobile |
| **Charts** (`charts/frame.tsx`, `line-chart.tsx`, `bar-chart.tsx`) | Lire les couleurs d’encre et de grille depuis des variables CSS (`ink` dynamique selon la surface) au lieu de `#868693` en dur ; pointes et halos de courbe doux ; vue Tableau inchangée | L’infobulle (`#tip` ou locale) et la navigation clavier fléchée doivent rester 100 % fonctionnelles |
| **ChannelAvatar & Planètes** (`channel-avatar.tsx`, `lib/planet.ts`, `index.css` `.planet`) | Ajouter un vernis spéculaire doux / halo Y2K cohérent (sans casser le liseré exact de couleur de chaîne ni l’anneau top 3 `window.planetRing`) | Préserver `window.planetInner`, `window.planetSvgBody`, `window.planetPhotoChanged` et le cache blob 160 px |
| **ChannelCard** (`overview/channel-card.tsx`) | Carte Dark Cosmic (`Orbit Surface`) avec capsule glossy, liseré couleur de chaîne lumineux, grille 2×2 en tuiles douces et barre d’écriture en dégradé | Préserver `data-open={ch.c}` géré par `legacy.js` |
| **MapView & Galaxy** (`map/map.tsx`, `map/galaxy.tsx`, `map/menu.tsx`) | Aligner `BAND` de `galaxy.tsx` sur la palette Y2K (`#F17BD7`, `#B65CFF`, `#7045FF`, `#75DFF5`, `#FFE08A`), rafraîchir les HUDs et tiroirs en Cosmic Glass glossy | **Ne pas réécrire le moteur impératif de `renderMap` dans `legacy.js`** ; seules ses couleurs/CSS tokens via variables CSS sont ajustés |
| **Rapports PDF** (`rosters/roster-report.ts`, `lib/report.ts`, `scripts/rapport-mensuel.mjs`) | Fait autrement (2.18.0, D25-11) : papier blanc, d'après la version C | Un seul style, `app/src/lib/rapport-papier.mjs` ; chiffres de `roster-report.ts` et de `scripts/rapport-mensuel.mjs` alignés (`CLAUDE.md`) |

---

## 5. Règles d’Accessibilité, Performance & Bundle

1. **Contraste WCAG AA obligatoire** : ≥ 4,5:1 pour tout texte normal, ≥ 3:1 pour grands titres, bordures de champs (`--field-edge`) et éléments graphiques. Les reflets glossy ne doivent jamais réduire le contraste du texte d’un bouton.
2. **Mouvements réduits (`prefers-reduced-motion: reduce`)** : couper toutes les rotations orbitales, tickers, flottements Soft 3D et transitions de déplacement ; préserver uniquement les fondus d’état essentiels.
3. **Propriétés animées nommées** : interdiction stricte de `transition-all` et d’animer `width`, `height`, `top`, `left`.
4. **Budget du fichier unique `twitch-overlap.html`** :
   - Surveiller la taille générée après chaque lot (`twitch-overlap.html` fait actuellement ~1,87 Mo).
   - Seuil d’alerte fixé à **2,5 Mo** (polices WOFF2 ciblées en latin, zéro modèle 3D `.glb` lourd embarqué, SVGs optimisés, `three` déjà partagé avec « intro.tsx » (retiré en 2.1.0)).
5. **Pièges React / Legacy (`app/CLAUDE.md`)** :
   - Jamais de balise `<section>` dans les composants React (`legacy.js` masque toutes les `<section>` sauf l’onglet courant).
   - Jamais de classe `av` sur une `<img>`.
   - `npm run build` dans `app/` (`tsc --noEmit && vite build && node scripts/publier.mjs`) obligatoire après toute modification dans `app/src/`.
