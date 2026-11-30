# Critères d’Acceptation & Protocole QA — OVERLAP : Y2K DREAMSCAPE

> Ce document définit la **Definition of Done** contractuelle du programme de refonte. Aucun lot (`LOT 00` à `LOT 10`) ne peut être déclaré terminé sans validation de l’ensemble des portes applicables ci-dessous.

---

## 1. Portes Techniques Obligatoires (chaque LOT modifiant `app/src/`)

| Contrôle | Commande / Méthode | Critère de passage |
|---|---|---|
| **Typage TypeScript** | `cd app && npm run build` (`tsc --noEmit`) | 0 erreur, 0 `@ts-ignore` ajouté pour masquer un type cassé |
| **Build single-file** | `vite build && node scripts/publier.mjs` | `twitch-overlap.html` régénéré sans erreur ; taille ≤ **2,5 Mo** |
| **Zéro requête externe** | Inspection réseau Chrome sur `file:///.../twitch-overlap.html` | 0 requête vers Google Fonts, CDN JS/CSS ou assets externes (hors Supabase/Twitch configurés) |
| **Intégrité des docs** | `node scripts/audit-projet.mjs` | 0 nouveau lien ou chemin cassé introduit |
| **Propreté du diff** | `git diff --stat` et revue ciblée | 0 modification de `collecteur.mjs`, `schema.sql`, `app/src/legacy/bridge.ts` (sauf lot explicitement autorisé) |

---

## 2. Portes Fonctionnelles & Invariants Legacy (Non-Régression)

1. **Pont DOM `app/src/legacy/legacy.js`** :
   - `#dot`, `#btnStart`, `#btnStop`, `#filters`, `#period`, `#langLbl`, `#langSeg`, `#chanSel`, `#tip` présents et pilotables sans erreur console.
   - Aucune balise `<section>` introduite dans les composants React (`app/CLAUDE.md`).
   - Aucune classe `av` posée sur une `<img>`.
   - Les attributs délégués `[data-open]`, `[data-goto]`, `[data-part]`, `[data-chat]`, `[data-clip]` fonctionnent au clic clavier et souris.
2. **Moteur de la Carte (`MapView`)** :
   - `mount()`, zoom (`+`/`-`/`0`/`C`), pause (`P`/`Espace`), mode Globe (`G`), aide (`?`), menu (`M`), sélection d’une planète et double-clic vers `Par chaîne` opérationnels.
3. **Planètes (`app/src/lib/planet.ts`)** :
   - Liseré couleur exacte de chaîne, initiale de repli ≥ 20 px, anneau top 3 (`window.planetRing`), aucune altération du rendu photo validé en `2.0.15` sans accord explicite.
4. **Rosters & Rapports** :
   - Persistance `localStorage` (`twitch-overlap-rosters-v2`) intacte ; exports CSV et PDF (`roster-report.ts`, `export-report.tsx`) cohérents avec `scripts/rapport-mensuel.mjs`.
5. **Honnêteté des données (`PRODUCT.md`)** :
   - Aucune fausse donnée injectée en production ; les états vides, sans API ou base non à jour affichent leurs messages exacts ; libellé « pseudonymisées » respecté.

---

## 3. Portes UI/UX, Accessibilité & Performance

### A. Contraste & Lisibilité (WCAG 2.1 AA)
- **Texte normal** (< 18 px) : ratio ≥ **4,5:1** vérifié sur Dark Cosmic (`#090914`, `#171426`, `#261C3C`) ET sur Light Editorial (`#FFFFFF`, `#F7F5FC`, `#EEEAF6`).
- **Grands titres (Bubble 3D / KPIs) & éléments graphiques / bordures de champs** : ratio ≥ **3:1**.
- **Données comparables** : toujours en `JetBrains Mono` avec `tabular-nums`, alignées à droite dans les tableaux ; **aucune** typographie Bubble 3D sur les tableaux, formulaires, infobulles ou labels.
- **Vues Tableau des graphiques** : la bascule Graphique / Tableau dans `ChartFrame` reste accessible et complète (l’infobulle n’est jamais l’unique moyen de lire un chiffre).

### B. Motion & Accessibilité Clavier
- Aucune occurrence de `transition-all` dans `app/src/`.
- Aucune animation de `width`, `height`, `top`, `left`.
- Sous `prefers-reduced-motion: reduce` : Intro court-circuitée, rotation orbitale de `LandingMap` et `Galaxy` stoppée, ticker raids figé et défilable, points animés de `FlowsMap` désactivés, transitions de translation coupées.
- Focus visible (`focus-visible`) net sur tous les contrôles interactifs (navigation, pilules, graphiques au clavier, modales, popovers).

### C. Matrice de Vérification Visuelle Chrome Headless (`SUIVI.md` §9)
Chaque lot UI doit être vérifié sur `npm run dev` avec captures Chrome headless aux résolutions suivantes :
- **Desktop large** : `1440 × 1000`
- **Laptop / Tablette paysage** : `1024 × 768` (surveiller troncature breadcrumb et boutons Rosters)
- **Mobile** : `390 × 844` (et `320 × 640` pour `#period` et tiroir navigation)

États `?demo` minimums à couvrir selon le lot :
- `?accueil` (Intro + Landing)
- `?demo` (Vue d’ensemble : standard, `&raidsbande=0`, `&direct=vide`)
- `?demo=audiences` (et `&byday=non`)
- `?demo=rosters`
- `?demo=channel` (et `&echanges=vide`, `&bilan=vide`)
- `?demo=game`, `?demo=chat`, `?demo=clip`
- `?demo=map` (et `&menu`)
- `?demo=settings&chaines=40`

---

## 4. Critère de Validation Finale du Programme (`LOT 10`)
1. Tous les lots `LOT 00` à `LOT 10` marqués **Terminé** dans `UI_REDESIGN_STATUS.md`.
2. Signature visuelle Y2K Dreamscape nette (Bubble 3D + Soft 3D + Glossy + Cosmic + Light Editorial) sans perte de densité analytique ni ressemblance à un SaaS sombre générique.
3. Ouverture réussie du fichier généré `twitch-overlap.html` en `file://` et test Docker (`app/Dockerfile` / `app/server.js`) vérifié si applicable.
4. `DESIGN.md` mis à jour comme référence officielle et `CHANGELOG.md` incrémenté.
