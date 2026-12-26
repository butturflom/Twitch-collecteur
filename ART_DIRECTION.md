# Direction Artistique — OVERLAP : Y2K DREAMSCAPE

> **Historique depuis le 09/12/2026** : Y2K DREAMSCAPE est retirée en entier (décision D9-15, `SUIVI.md` §4). Deep Space, qui l'a remplacée, l'a été à son tour : la référence visuelle est `DESIGN.md`, Partie I (« Playful Intelligence », version C). Ce document ne fait plus foi ; il est gardé pour mémoire.

> **Statut du document** : Spécification de travail du LOT 00 ; en cas d'écart, `DESIGN.md` fait foi.
> **Relation avec `DESIGN.md`** : Depuis le 30/11/2026, `DESIGN.md` (Y2K DREAMSCAPE, v1.1 au 02/12) est la référence visuelle officielle ; l'ancienne identité « L’Observatoire » (thème sombre uniquement) n'en est plus une, même si l'interface en production (`v2.0.22`) n'a pas encore basculé page par page. Ce document garde la version détaillée de la direction artistique **Y2K Dreamscape** (typographie expressive à deux niveaux, rendu Soft 3D / Glossy, thèmes clair et sombre). En cas de contradiction, `DESIGN.md` gagne.
> **Invariants préservés** : Seule l’identité visuelle et l’ergonomie évoluent. Les contraintes de `PRODUCT.md` et `CONFORMITE.md` (pseudonymisation, honnêteté des données, français tutoyé, aucune donnée inventée) et le pipeline de collecte (`collecteur.mjs`, `schema.sql`, `app/src/legacy/legacy.js` hors rendu) sont intouchés.

---

## 1. Positionnement & Intention Créative

Overlap passe d’une esthétique « observatoire sombre inspiré SaaS développeur » (`Linear / Vercel / Raycast` noté dans `app/src/index.css`) à une identité propriétaire forte : **Y2K Dreamscape**.

L’objectif est de faire d’Overlap un **instrument d’analyse communautaire reconnaissable au premier coup d’œil** — à mi-chemin entre l’optimisme rétro-futuriste des années 2000 (volumes doux, matières gel/plastique, icônes cosmiques flottantes, typographie gonflée) et la rigueur éditoriale contemporaine (surfaces aérées, hiérarchie nette, tableaux ultra-lisibles).

### Ce qu’Overlap devient
- **Identitaire et mémorable** : une vraie signature visuelle pour les streamers, managers et agences (`PRODUCT.md`).
- **Tactile et lumineux** : des objets Soft 3D et des surfaces glossy maîtrisées sur les zones immersives et de marque.
- **Éditorial et chirurgical sur la donnée** : un espace de travail clair, calme et contrasté dès qu’il s’agit de comparer, filtrer ou lire des tableaux denses.

### Ce qu’Overlap refuse
- Ressembler à un dashboard SaaS générique sombre (cartes zinc répétitives, néons gratuits).
- Tomber dans le pastiche Y2K illisible (chromes froids agressifs, polices fantaisie sur les tableaux, textures bruitées derrière les chiffres).
- Sacrifier la vitesse d’ouverture du fichier autonome (`twitch-overlap.html` en `file://`) sous le poids d’assets 3D externes.

---

## 2. Les 6 Piliers Y2K Dreamscape appliqués à Overlap

| Pilier | Traduction concrète dans Overlap | Zones d’application prioritaires | Garde-fous |
|---|---|---|---|
| **1. Y2K Nostalgia** | Esthétique rétro-futuriste optimiste, formes organiques, capsules pilules, micro-étincelles à 4 branches, composition asymétrique des écrans vitrine | Intro, Page d’accueil (`app/src/components/landing/landing.tsx`), en-têtes immersifs, badges de statut | Jamais de surcharge visuelle sur les tableaux, graphiques et formulaires |
| **2. Bubble / 3D Typography** | Typographie expressive gonflée, arrondie, volumétrique, effet gel/plastique avec reflets spéculaires et dégradés lumineux | Wordmark « Overlap », titre de l’Intro (remplace « Observer »), hero `H1` de la Landing, chiffres-titres signature (ex. le « 96 % » d’Audiences), titres de sections vitrines | Réservée au branding et aux têtes d’affiche ; jamais sur les labels, cellules, axes de graphiques ou corps de texte |
| **3. Soft 3D** | Sphères douces, capsules, planètes organiques, anneaux orbitaux, éclairage studio chaud/iridescent | `ChannelAvatar` (`app/src/lib/planet.ts`), astre central Twitch, décors flottants de la Landing et de l’Art Lab, podium Emotes (`app/src/components/chat/chat.tsx`) | Réutiliser `three` déjà embarqué et des rendus légers/SVG ; préserver la fluidité de la Carte à 100 chaînes |
| **4. Glossy Design** | Matières gel translucides, plastique laqué, reflets spéculaires supérieurs (arc blanc doux), dégradés lumineux, profondeur vitreuse | Boutons d’action principaux, pilules actives (`ChannelPicker`, `Segmented`), pastilles de statut, badges Live, cartes Hero | Éviter le métal gris/chrome froid dominant ; doser la brillance pour garantir ≥ 4,5:1 de contraste sur le texte |
| **5. Cosmic Design** | Planètes, orbites, poussière stellaire colorée, halos doux, nébuleuses dégradées violet-rose-cyan | `MapView` (`app/src/components/map/map.tsx`), `Galaxy` (`app/src/components/map/galaxy.tsx`), fonds Dark Cosmic, `LandingMap`, constellation `Recoup` | Ne jamais masquer les traits de chevauchement ni les noms de chaînes sur la Carte |
| **6. Editorial Minimalism** | Espaces négatifs généreux, navigation latérale épurée, alignements stricts, tableaux sobres, notes méthodologiques claires | Tous les tableaux (`DataTable`, `Matrix`), `LineChart`, `BarChart`, `Réglages`, `Rosters`, `Par jeu`, zones d’analyse détaillées | Le minimalisme éditorial gouverne toute lecture analytique ; aucune décoration dans les cellules de données |

---

## 3. Charte Graphique Officielle

### Palette principale (Accents & Brand)
| Jeton logique | Nom officiel | Hex | Rôle dans Overlap |
|---|---|---|---|
| `--y2k-orbit-purple` | **Orbit Purple** | `#7045FF` | Accent structurel principal, focus ring, actions primaires, première série analytique |
| `--y2k-nebula-purple` | **Nebula Purple** | `#B65CFF` | Transitions de dégradés, états actifs secondaires, halos d’orbite |
| `--y2k-bubble-pink` | **Bubble Pink** | `#F17BD7` | Highlights glossy, accents Y2K, deuxième pôle des dégradés signature |
| `--y2k-dream-cyan` | **Dream Cyan** | `#75DFF5` | Reflets froids lumineux, flux organiques, deuxième série analytique (sur Dark Cosmic) |
| `--y2k-stardust-gold` | **Stardust Gold** | `#FFE08A` | Étoiles centrales de systèmes (Carte), récompenses/podium rang 1, éclats ponctuels |
| `--y2k-candy-coral` | **Candy Coral** | `#FF8DAD` | Accents chauds Y2K, podium/badges spéciaux, fin de dégradé Candy Orbit |

### Univers Dark Cosmic (Fonds sombres)
| Jeton logique | Nom officiel | Hex | Usage |
|---|---|---|---|
| `--cosmic-black` | **Cosmic Black** | `#090914` | Fond profond des scènes spatiales (Intro, Carte, Hero Landing) |
| `--deep-space` | **Deep Space** | `#171426` | Toile de fond Dark Cosmic des sections immersives et barre de navigation sombre |
| `--orbit-surface` | **Orbit Surface** | `#261C3C` | Surface des panneaux, cartes de chaînes live et popovers en contexte Dark Cosmic |
| `--nebula-border` | **Nebula Border** | `#393348` | Filets, séparateurs et bordures structurelles en contexte Dark Cosmic |

### Univers Light Editorial (Fonds clairs)
| Jeton logique | Nom officiel | Hex | Usage |
|---|---|---|---|
| `--pure-white` | **Pure White** | `#FFFFFF` | Surface des panneaux de données, tableaux et champs en contexte Light Editorial |
| `--dream-white` | **Dream White** | `#F7F5FC` | Toile de fond principale des pages et zones d’analyse détaillées |
| `--soft-lavender` | **Soft Lavender** | `#EEEAF6` | Surfaces secondaires, en-têtes de tableaux, gouttières de contrôles segmentés |
| `--lavender-gray` | **Lavender Gray** | `#E5DFF2` | Filets, bordures de séparation, états de survol subtils et diagonales de matrice |

### Dégradés officiels
| Nom | Composition | Usage autorisé |
|---|---|---|
| **Nebula Dream** | `#7045FF → #B65CFF → #F17BD7` | Boutons primaires glossy, typographie Bubble 3D, bordures/lueurs de marque |
| **Cosmic Flow** | `#75DFF5 → #B65CFF` | Flux de migrations (`FlowsMap`), barres de progression spéciales, éclats cyan-violet |
| **Candy Orbit** | `#F17BD7 → #FF8DAD → #FFE08A` | Accents festifs, podiums, capsules Soft 3D décoratives, éclats stellaires |
| **Deep Universe** | `#261C3C → #7045FF → #090914` | Arrière-plans de scènes immersives (Intro, Hero Landing, sections cosmiques) |

### Couleurs sémantiques & Couleurs de chaînes (Invariants)
- **Live** : conservé dédié à l’état « en direct » uniquement (`#FF4757` / variante lisible selon le fond clair ou sombre).
- **Signaux** (`Vert`, `Ambre`, `Rouge` de tendance/erreur) : adaptés en contraste pour respecter WCAG AA (≥ 4,5:1) sur **both** `#171426`/`#261C3C` et `#FFFFFF`/`#F7F5FC`.
- **Couleurs de chaînes** (`useAvatarColor` / `app/src/lib/avatar-color.ts`) : restent issues du logo du streamer et continuent d’habiller le liseré, l’anneau de planète et les courbes de chaque chaîne.

---

## 4. Système d’Alternance des Fonds (Mixed Background System)

Le mélange Dark Cosmic / Light Editorial obéit à une **règle UX stricte : Immersion en haut / Éditorial en lecture**. On ne juxtapose jamais aléatoirement deux cartes claire et sombre côte à côte.

| Surface / Onglet | Mode assigné | Architecture de transition |
|---|---|---|
| **Intro Three.js** (« app/src/components/intro/intro.tsx » (retiré en 2.1.0)) | **Dark Cosmic** | Plein écran `#090914` + Deep Universe |
| **Page d’accueil** (`app/src/components/landing/landing.tsx`) | **Dark Cosmic** (avec option bloc éditorial bas de page) | Hero cosmique immersif `#090914` → `#171426` ; section « Ce que ça mesure » lisible et structurée |
| **Carte** (`app/src/components/map/map.tsx`) | **Dark Cosmic** | Plein écran galactique ; HUDs sur `Orbit Surface`, sans flou d'arrière-plan |
| **Vue d’ensemble** (`app/src/components/overview/overview.tsx`) | **Mixed** | **Zone haute Dark Cosmic** : `Activity` (KPIs), `RaidTicker`, `LiveNow`, `ChannelGrid` (`ChannelCard`) → **Transition organique/courbe vers Zone basse Light Editorial** (`#F7F5FC`) : `Recoup`, `LineChart`s, `Participation`, `Phase3Analysis`, `RhythmBlock`, `Extra` |
| **Audiences** (`app/src/components/audiences/audiences.tsx`) | **Mixed** | **Zone haute Dark Cosmic** : bandeau signature « 96 % » (Bubble 3D) + `FlowsMap` → **Zone basse Light Editorial** : `Matrix`, paires, tableaux de flux et nomades |
| **Par chaîne** (`app/src/components/channel/channel.tsx`) | **Mixed** | **Bandeau supérieur Dark Cosmic** (`ChannelPicker` + `Hero` + `Kpis` essentiels) → **Corps Light Editorial** (`LiveToday`, graphiques, tableaux, `RaidExchanges`, `RaidBilan`, `Sticky`, `History`) |
| **Chat** (`app/src/components/chat/chat.tsx`) | **Mixed** | **Scène haute Dark Cosmic** (`ChannelPicker` + `Hero` + `Podium` des 3 emotes en Soft 3D) → **Corps Light Editorial** (`KindBar`, `Moods`, `MeterList`, mots, tableaux comparatifs) |
| **Rosters** (`app/src/components/rosters/rosters.tsx`) | **Light Editorial** | Workspace clair (`#F7F5FC` / `#FFFFFF`), en cohérence directe avec les rapports PDF imprimés (`roster-report.ts`) |
| **Par jeu** (`app/src/components/game/game.tsx`) | **Light Editorial** | Tables denses et matrice de chevauchement sur fond `#F7F5FC` / `#FFFFFF` |
| **Clip** (`app/src/components/clip/clip.tsx`) | **Light Editorial** | Tableaux de moments et clips, lecture rapide des timestamps et liens VOD |
| **Réglages** (`app/src/components/settings/settings.tsx`) | **Light Editorial** | Formulaires, gestion des 100 chaînes, suggestions de raids, sauvegardes et exports |
| **Cadre Shell** (`app-sidebar.tsx`, `app-header.tsx`) | **Toujours Dark Cosmic** | Quel que soit le thème de la page (décision du 02/12) : le cadre reste discret et unifié |

---

## 5. Système Typographique à Deux Niveaux

### Niveau 1 — Brand & Expressive Typography (Bubble / 3D / Glossy)
- **Usage** : Logo/Wordmark « Overlap », titre animé de l’Intro, `H1` de la Landing, grands indicateurs d’accroche (« 96 % »), titres de bannières immersives.
- **Rendu** : Lettres arrondies et gonflées, contour doux, dégradé interne (Nebula Dream ou Candy Orbit), reflet spéculaire supérieur blanc translucide et ombre portée douce teintée (jamais de texte brut illisible).
- **Implémentation adaptée à `twitch-overlap.html` (fichier HTML unique hors-ligne)** :
  - **Wordmark & compositions majeures** : SVG vectoriel dédié multi-calques (extrusion douce + gradient + masque de reflet spéculaire + halo) garantissant un rendu identique sur Windows/Mac/Linux à 0 ko de dépendance réseau.
  - **Titres dynamiques (ex. chiffres Bubble)** : Police display arrondie locale embarquée en WOFF2 (`unicode-range` latin, poids ciblé ≤ 50 Ko) habillée d’une classe utilitaire CSS glossy/3D (multi-`text-shadow` doux + `background-clip: text` + pseudo-reflet) avec repli propre sous `prefers-reduced-motion` et contraste vérifié.

### Niveau 2 — Functional Typography (Lisibilité & Précision)
- **Police d’interface & corps** : **Plus Jakarta Sans** (recommandée comme évolution d’Inter pour sa géométrie plus douce et contemporaine en phase avec le Y2K Dreamscape, tout en restant neutre et lisible à 11–14 px ; embarquée localement en WOFF2 variable). *Alternative de repli conservée si le budget octets l’exige : Inter déjà embarquée dans `app/src/assets/fonts/inter-latin.woff2`.*
- **Police de données** : **JetBrains Mono** (déjà embarquée dans `app/src/assets/fonts/jetbrains-mono-latin.woff2`), avec `tabular-nums`, réservée aux chiffres comparables, tableaux, codes de langue et horodatages.
- **Invariants conservés** :
  - Aucune capitale espacée ni micro-étiquette en mono pour les libellés.
  - Chaque bloc de données conserve sa note méthodologique explicative.

---

## 6. Architecture de l’Overlap Art Lab

L’**Overlap Art Lab** est le banc d’essai visuel obligatoire du `LOT 01` avant toute modification des écrans de production.

### Choix d’architecture retenu : Mode `?artlab` intégré dans `app/` (dev-only)
- **Pourquoi ce choix** :
  1. Contrairement à un Storybook externe ou un fichier HTML séparé, un point d’entrée dans `app/src/dev/` (activé par `?artlab` sous `npm run dev`, exactement comme `?demo` dans `app/src/main.tsx`) **partage les vrais jetons CSS de `app/src/index.css`**, les vrais composants de `app/src/components/ui/` et les vraies données fictives de `app/src/dev/demo.ts`.
  2. Il est **exclu du build de production** (`import.meta.env.DEV`), donc **0 octet ajouté** au fichier `twitch-overlap.html` final tant qu’il n’est pas activé explicitement.
  3. Un script ou drapeau de build optionnel pourra exporter un instantané autonome si besoin de revue hors `vite dev`.
- **Risque écarté** : Zéro dérive entre un « lab » isolé et les composants réels de l’application.

### Modules obligatoires de l’Overlap Art Lab
1. **Typography Lab** : comparatif Bubble 3D (wordmark SVG + titres display + métriques géantes) vs Plus Jakarta Sans / Inter + JetBrains Mono sur fonds Dark Cosmic et Light Editorial ; vérification de lisibilité à 11 px, 13,5 px et 52 px.
2. **Color & Surface Lab** : nuancier interactif des 6 couleurs principales, des 4 palettes Dark Cosmic, des 4 palettes Light Editorial, des 4 dégradés officiels, avec calcul/affichage des ratios de contraste WCAG (≥ 4,5:1).
3. **3D & Glossy Asset Lab** : bac à sable des formes Soft 3D (sphères, capsules, planètes `lib/planet.ts` avec traitement glossy, anneaux, étoiles à 4 branches, podium 3D), testant le poids et les FPS sous Chrome.
4. **Component Lab (Dual-Surface)** : tous les atomes (`Button`, `Badge`, `Input`, `Segmented`, `Card`, `StatCard`, `DataTable`, `ChartFrame`, `ChannelCard`, `ChannelPicker`) affichés côte à côte dans une colonne **Dark Cosmic** et une colonne **Light Editorial**.
5. **Light / Dark Transition Preview** : maquette de la couture visuelle entre zone haute Dark Cosmic et zone basse Light Editorial (courbe/onde douce vs séparation nette) pour valider le Mixed Background System.
6. **Dashboard Preview** : assemblage miniature d’un écran `Vue d’ensemble` mixte nourri par les vraies structures de `OverviewData` (`app/src/dev/demo.ts`), avant lancement des lots de production.
