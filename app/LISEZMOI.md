# Tableau de bord — code source (React + Tailwind + shadcn/ui)

Le fichier `../twitch-overlap.html` est maintenant **généré** à partir de ce dossier. Ne le modifie plus à la main : tes changements seraient écrasés au prochain build.

## Commandes (dans ce dossier `app`)

```powershell
npm install        # une seule fois
npm run dev        # aperçu en direct sur http://localhost:5173 (se recharge à chaque modification)
npm run build      # vérifie le code, construit, et recopie le résultat dans ../twitch-overlap.html
npm test           # tests des calculs
npm run fumee      # test de fumée de la Carte et d'Audiences en démo (Google Chrome doit être installé)
```

`npm run fumee` (`scripts/fumee.mjs`) démarre son propre serveur sur un port libre, pilote le Chrome installé sans fenêtre (`playwright-core`, aucun navigateur téléchargé) et bloque tout accès hors de ce serveur. Il échoue si une planète de la Carte n'est pas visible à une position finie, si le bandeau des raids manque en arrivant directement sur Audiences, si `NaN` ou `Infinity` apparaît, ou sur une erreur JavaScript non attrapée. Il compte les 8 chaînes en direct de `seedMap()` et les 5 raids de `tickerDemo()` : si la démo change, ajuster `PLANETES` et `RAIDS`.

Le build produit un seul fichier HTML autonome : le raccourci du Bureau (`ouvrir-twitch-overlap.vbs`) l'ouvre comme avant.

## Ajouter un composant 21st.dev

1. Sur 21st.dev, copie la commande d'installation du composant (`npx shadcn@latest add "https://21st.dev/r/…"`) et lance-la ici.
2. Le composant arrive dans `src/components/ui/`.
3. La version actuelle de la CLI shadcn écrit parfois `import { cn } from "cn"` et installe un paquet `cn`. Remplace par `import { cn } from "@/lib/utils"` et lance `npm uninstall cn`.
4. Utilise-le dans un composant React, puis `npm run build`.

Exemple déjà en place : **Stat Card** (`src/components/ui/stat-card.tsx`) pour les indicateurs de la vue d'ensemble.

## Comment c'est organisé (migration progressive)

- `src/App.tsx`, `src/components/` : la partie React (barre latérale, en-tête, titre de page, indicateurs).
- Structure de la page (2.0.58) : un lien d'évitement « Aller au contenu » en tête, puis `main#contenu` (`tabIndex=-1`) ; la Carte a un `h1` `sr-only`. Les zones qui défilent (`ui/table.tsx`, matrices) sont focalisables et nommées par `useScrollCue(label)` (`lib/scroll-cue.ts`) ; le titre du bloc qui contient un tableau vient de `TableLabel` (`ui/table.tsx`).
- Titres de pages (2.1.0) : texte en Inter dans la barre supérieure, un `h1` par page. Jusqu'à la 2.0.58, « components/ui/bubble-title.tsx » affichait une image par titre (src/assets/titres/, rendus Blender « q1 » en Quantico Bold) ; les deux sont retirés en 2.1.0 avec la charte Y2K.
- `src/legacy/` : l'ancienne interface, gardée telle quelle le temps de convertir les onglets un par un.
  - `legacy.js` : tout l'ancien code (collecte, base locale, Supabase, calculs, graphiques, carte).
  - `legacy-markup.html` : les filtres et les onglets que remplit l'ancien code.
  - `legacy.css` : ses styles, tous préfixés par `.legacy` pour ne pas gêner Tailwind.
  - `bridge.ts` : le pont. L'ancien code prévient React par des événements (`legacy:tab`, `legacy:overview`, `legacy:channel`, `legacy:chat`, `legacy:clip`, `legacy:game`, `legacy:overlap` et `legacy:flows` (onglet Audiences), `legacy:settings`, `legacy:map`) ; React l'appelle par `showTab()` et `openAddStreamer()`.

### Onglets déjà convertis

- **Vue d'ensemble** (`src/components/overview/`) : de haut en bas, activité de la période (`activity.tsx` : « nombre annoncé » et viewers actifs, `activityData()`), « Jour par jour » (`day-by-day.tsx` : 7, 30 ou 90 jours, journées passées par la fonction SQL `network_history`, journée en cours par `todayData()` ; durée propre, sans filtre de langue), bloc « En direct » (`hero.tsx` : chaînes en live, avec un renvoi vers les raids reçus dans Audiences), « En direct et chaînes » (`channel-card.tsx` : mini-cartes des chaînes en live, qui ouvrent « Par chaîne », et lignes des chaînes hors ligne avec leur planète endormie ; `live-now.tsx` : jeux du moment et streamers montants, `liveNowData()`), courbes, classements (`phase3-analysis.tsx`), rythme des chaînes (`rhythm.tsx`), puis, repliés, audience et followers. Participation du chat, pub déclarée et modération sont dans Chat (partie « Participation »). Tableaux en shadcn Table avec cases colorées. Le bandeau des raids et le bloc « Recoupements » ne sont plus dans la Vue d'ensemble (depuis la 2.0.52 : ils sont dans Audiences). L'ancien `renderOverview()` calcule et envoie l'événement `legacy:overview`.
- **Par chaîne** (`src/components/channel/`) : « Live du jour » (`live.tsx`) en tête, calculé par l'ancien code (`live` dans `legacy:channel`), lives précédents lus par `window.channelLives` ; sur « Aujourd'hui », ce bloc remplace les cases « Viewers max » et « Jeux streamés ». Barre de choix avec photos, bandeau de la chaîne (live, jeu, lien Twitch), indicateurs principaux en une seule grille, « Son univers » et « Écrivent aussi chez » juste dessous, jeux streamés, « Voir aussi » (liens vers Chat pour les types de messages et vers Par jeu pour les changements de jeu), puis un seul bloc « Raids » (recommandations, échanges, bilan des raids reçus). Événement `legacy:channel`.

- **Chat** (`src/components/chat/`) : choix « Toutes » ou une chaîne par recherche (`data-chat`), indicateurs en Bento (messages analysés, tonalités, types de messages et barre empilée), puis trois onglets à lien direct `?chat=ambiance|comparaison|participation` (qui ouvre Chat) : courbes, emotes (podium des 3 premières, en texte) et mots ; tableaux par chaîne ; participation du chat, pub déclarée et modération (`participation.tsx`, venus de la Vue d'ensemble : `part`, `brand`, `brandWide`, `mod` de `legacy:chat`, résumés quotidiens sur 7 jours, 30 jours et Tout). Événement `legacy:chat`.

- **Clip** (`src/components/clip/`) : choix « Toutes » ou une chaîne (`data-clip`), moments à clipper et clips. Événement `legacy:clip`.

- **Par jeu** (`src/components/game/`) : catégories, effet d'un changement de jeu, chevauchement entre jeux. Événement `legacy:game`.
- **Audiences** (`src/components/audiences/`, remplace Chevauchement et Flux) : une page en quatre temps, dans cet ordre. En tête, la part des viewers actifs qui n'écrivent que chez une chaîne, la répartition 1 / 2 / 3 ou plus et les liens « Aller à ». « Raids » : bandeau des derniers raids (`raid-ticker.tsx`), puis tableau des raids reçus (`trajets.tsx`). « Qui va où » (`trajets.tsx`, événement `legacy:flows`) : indicateurs, carte des migrations jour par jour (`components/flows/flows-map.tsx` : journées passées par la fonction SQL `flows_by_day`, journée en cours calculée par `flowsToday()`, points animés sauf mouvements réduits ; depuis la 2.2.1, chaînes alignées de gauche à droite, en colonne si la carte fait moins de 640 px de large), puis la liste des trajets (dessous, sur 1 à 3 colonnes selon la largeur), chaîne par chaîne, et les parcours nomades. « En commun » en fin de page (`commun.tsx`, événement `legacy:overlap`) : filtre de viewers propre à cette partie (`setOverlapFilter()`), 7 paires les plus proches rangées sur le pourcentage affiché, matrice des 7 chaînes les plus actives ; sur 7 jours, 30 jours et Tout, les paires en personnes-jours sont lues dans les résumés quotidiens (`src/lib/rollup-pairs.ts`). `data-goto="audiences" data-part="haut|raids|trajets|commun"` mène à une partie.
- **Réglages** (`src/components/settings/`) : source des données, chaînes suivies (recherche, ajout, retrait avec confirmation, liste en bloc), API Twitch, sauvegardes. L'ancien `renderSettings()` envoie l'état (`legacy:settings`) ; chaque bouton appelle une action de l'ancien code : `settingsMode`, `saveSupabase`, `runAddSearch`, `addFromSearch`, `importLocal`, `dropLocal`, `removeChan`, `saveChanList`, `saveApi`, `genToken`, `exportDb`, `importDbFile`, `resetDb`. Les messages d'état sont gardés dans `smsg` au lieu d'être écrits dans la page. **Attention** : `importLocal`, `dropLocal`, `saveApi` (coller un jeton), `settingsMode` (mode local ou nuage) et `saveChanList` (remplacer toute la liste) existent dans `legacy.js` mais n'ont pas de bouton dans React. L'ajout en bloc passe par `addChanList`, qui n'enlève rien. Le bloc des raids (`raid-suggestions.tsx`) lit `window.raidSuggestions()` : table `raid_events` sur 30 jours, doublons à moins d'une minute écartés, réponse gardée 10 minutes.
- **Carte** (`src/components/map/`) : React possède la page (`map.tsx` : commandes, aide, états ; `chrome.tsx` : ligne de statut, boutons à infobulle, légende repliable gardée sous `to2-map-legend` ; `sheet.tsx` : fiche de la chaîne choisie ; `menu.tsx` : filtres). Le bandeau « radar » et le journal que le moteur écrit restent dans la page, invisibles : `chrome.tsx` les recopie (activité, noms masqués, pause, Globe, rotation, passages) ; `legacy:map` porte `status` (langue et jeu filtrés, jeu en cours d’une chaîne). Sous 600 px, les commandes passent sous la carte. La carte elle-même reste dessinée image par image par le moteur de l'ancien code (disposition, rotation, glisser, zoom, radar, activité en direct), dans les éléments que React lui fournit : l'ancien `renderMap()` envoie `legacy:map` avec `mount(els)`, React appelle `mount` et reçoit les commandes du moteur (`zoomIn`, `zoomOut`, `fit`, `recenter`, `select`, `find`, `group`, `stop`) ; le moteur prévient React par `els.notify(...)`. Les actions du menu passent par `mapAction(...)`. **Ma Constellation** (2.2.0, `constellation.tsx`) : champ de recherche posé sur la carte (en haut à droite ; sous le statut si la carte fait moins de 1 000 px de large, et sur téléphone) ; 1 à 3 chaînes suivies gardées dans `cfg.mapStars` par `mapAction("stars", liste)`, sans redessiner la carte (le moteur en place relit la liste : `mapStarsHook`). Le moteur met en avant ces chaînes et leurs voisines reliées (`focusSet`), sous la chaîne choisie au clic, survolée ou le groupe mis en avant. Recommandations : `window.constellationRows(stars, d0)` (une requête) puis `constellationRecs` (`src/lib/calculs.ts`). Le bloc porte `data-hud-zone="stars"` : la vue d'ensemble lui réserve le haut ou le côté, celui qui garde la plus grande échelle (`fitView`), et `api.zonesChanged()` recadre quand il change de taille ; sur téléphone, recommandations dépliées par-dessus la carte (`stars-over`) et bloc effacé pendant la fiche. La Carte n'a pas de période : `render()` lui donne `Q(true)` (tout le détail, pour les liens et les groupes) ; la taille des planètes et les filtres Statut, Jeu en cours et Audience minimale lisent le direct (`info`).

### Graphiques (`src/components/charts/`)

`LineChart` (courbes) et `BarChart` (barres) remplacent les anciens `lineChart()` et `barChart()`. L'ancien code prépare les données avec `lineSpec(séries, {unit, pct, yFloor, gaps, h})` (séries réduites à 500 points, périodes sans écoute) et React dessine : réticule et infobulle, navigation au clavier (flèches, Maj + flèches, Début, Fin, Échap), bascule **Graphique / Tableau** sur chaque graphique. Règles suivies (compétence « dataviz ») : traits de 2 px, quadrillage plein et discret, légende dès 2 séries, libellés en bout de courbe (4 séries au plus, masqués sous 480 px de large), barres de 24 px au plus avec haut arrondi. La palette des chaînes (`PAL` dans `legacy.js`) passe le validateur de couleurs en thème sombre.

Pour vérifier l'infobulle sans souris : `?demo&hover=0.4` simule un survol à 40 % de la largeur du premier graphique.

Blocs partagés : `src/components/shared/blocks.tsx` (barre de choix, bandeau, indicateurs, moments, clips) et `src/components/shared/matrix.tsx` (matrice de chevauchement de l'onglet Par jeu : `matrixData()` dans l'ancien code, qui sert aussi à la matrice resserrée d'Audiences).

### Langues des chaînes

Par défaut, la langue vient de Twitch (langue du dernier stream relevé). Le tableau `LANG_FIX` en haut de la partie « Langue » de `legacy.js` la remplace à la main : `us` pour un streamer américain (compté comme anglophone), plusieurs codes pour une chaîne multilingue (`shadowkekw:['ru','en']`, la première est la principale ; elle apparaît alors dans chaque filtre de langue concerné). L'affichage passe par `src/components/lang-badge.tsx` : pastille grise pour une langue, violette avec une icône pour plusieurs ; l'ukrainien (`uk`) s'affiche UA.

### Convertir un autre onglet

1. Dans `legacy.js`, faire calculer à `renderXxx(q)` des données (pas du HTML) et les envoyer avec `window.dispatchEvent(new CustomEvent('legacy:xxx', {detail: …}))`.
2. Dans `bridge.ts`, déclarer leur type et `export const useXxxData = legacyStore<…>("legacy:xxx")`.
3. Afficher avec des composants React (voir `components/overview/parts.tsx` : `Section`, `DataTable`, `ChannelCell`, `heat`, `MeterList` ; et `components/charts/` pour les graphiques).

Pièges :
- N'utilise pas de balise `<section>` dans React : l'ancien code masque toutes les `<section>` qui ne sont pas l'onglet affiché.
- N'utilise pas la classe `av` sur une image React : l'ancien code remplace lui-même ces images quand elles ne se chargent pas.
- Les clics sur `data-open="chaîne"` (ouvrir une chaîne) et `data-goto="onglet"` restent gérés par l'ancien code, y compris sur des éléments React.

### Mode démo

`npm run dev`, puis ouvre http://localhost:5173/?demo (ou `?demo=channel`, `?demo=chat`, `?demo=game`, `?demo=audiences` (`?demo=overlap` et `?demo=flows` y mènent aussi), `?demo=settings` qui ouvre simplement les Réglages, `?demo=map` qui remplit la base EN MÉMOIRE avec 12 chaînes et 3 000 viewers fictifs pour que le moteur de la Carte ait quelque chose à dessiner ; `?demo=map&planetes=100` : 100 chaînes en direct, pour mesurer la fluidité ; `?demo=map&constellation=vide|non|erreur|lent` : recommandations de Ma Constellation, calculées par défaut comme le résumé quotidien sur les présences fictives) : les onglets convertis affichent un jeu de données fictif (`src/dev/demo.ts`), pratique pour travailler le design sans vraie base. Ce mode n'est jamais inclus dans le build (il n'existe que dans `npm run dev`).

Paramètres de démo : `&sticky=bas|haut|petit|peu` (fidélité du chat), `&rythme=vide|calme` (alertes de rythme), `?demo=rosters&compare=etoiles,xari,gotaga` (comparaison de chaînes), `?demo=rosters&chevauchement=court|erreur` (« Chevauchement sur la durée » avec 5 journées, donc pas assez, ou lecture impossible ; `&histo=non` : pas de base ; les cartes viennent des rosters gardés dans ce navigateur : il en faut un d'au moins 2 chaînes), `&histo=non` (base pas à jour, couvre l'historique, la fidélité et les alertes), `&aud=vide|calme` (Audiences sans données, ou sans trajet aujourd'hui), `&byday=N` ou `&byday=non` (journées passées de la carte des migrations), `?demo=audiences&beaucoup` (30 chaînes dans « Chaîne par chaîne »). Audiences, « En commun » : `&recouproll=non|vide|erreur|trou|rien` (paires en personnes-jours sur 7 jours, 30 jours et Tout : base sans la table, aucune journée résumée, lecture en échec, une journée manquante, aucun commun ; `&histo=1` : une seule journée). Vue d'ensemble : `&direct=vide|calme|debut|vieux|arret|local|noapi|chargement` (états d'« En ce moment »), `&activite=partiel|sansapi|vide|zero` (avec « 7 jours » pour `partiel` ; `vide` : aucun relevé, comptes affichés « — » ; `zero` : des relevés sans message, vrais « 0 »), `&histo=plein|trou|1|ancien|non` (« Jour par jour » ; `ancien` : schema.sql pas rejoué), `&modroll=non|vide|plein|trou|sansdel` (modération sur 7 jours, 30 jours et Tout : base sans le résumé, aucune journée résumée, toute la fenêtre, une journée manquante, messages supprimés pas encore résumés ; `&histo=non` couvre aussi ce bloc). Par chaîne, « Live du jour » : `?demo=channel&live=encours|termine|plusieurs|veille|debut|fin|aucun|jamais|sansreleve` (en cours, terminé, plusieurs lives, commencé la veille, début non observé, fin non observée, aucun live aujourd'hui, aucun live connu, aucun relevé du jour) et `&lives=non|local|vide` (fonction SQL absente, mode local sans historique, aucun autre live). « Recommandations de raid » : elles s'affichent pour une chaîne en direct (par défaut), `&live=termine` montre le cas hors direct, `&reco=peu|vide|sansapi` pas assez de données, aucune cible, ou sans API (ce bloc seul). La page d'accueil ne s'affiche jamais en démo ; `?accueil` la rouvre sur le fichier construit.


## Rendus 3D avec Blender

`src/dev/planetes/` garde les sources des planètes (images livrées dans `src/assets/planetes/`). Rien de l'application ne les importe, et elles ne sont pas embarquées dans le build.

- `planetes.py` : script Blender, graines fixes. Il rend les 3 pistes (A, B, C) en PNG 160 px plus `manifeste.json` (généré, non versionné), dans `rendus/` à côté du script. Rejouer : `"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python planetes.py` (aucun autre argument ; vérifié avec Blender 5.3.0, environ 22 s, rendu identique octet pour octet aux PNG B livrés). Les planètes livrées sont les modèles B (`B-c1.png` = `c1.png`, `B-c1-uv.png` = `c1-uv.png`).
- `construire.mjs` : `node construire.mjs` assemble `planetes-proto.html` (autonome, images en data URL) depuis `gabarit.html` et `rendus/`. Fichier généré, non versionné, ainsi que `rendus/`.
- `mesurer.mjs` : `node mesurer.mjs [headless] [zoom] [lent]` mesure la fluidité de `planetes-proto.html?banc&carte` dans Chrome (profil temporaire, protocole DevTools).
- Pour rejouer sans toucher au dépôt, copier `planetes.py` hors du dépôt : le dossier `rendus/` se crée à côté de la copie.
- Règle : ne jamais écraser `src/assets/planetes/` sans décision de l'utilisateur.