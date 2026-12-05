# D0 · état des lieux (05/12, tableau de bord 2.0.42)

Aucun code modifié. Captures hors dépôt : `C:/Users/User/Documents/overlap-archives/2026-12-05-d0/` (181 PNG, 9 PDF, `mesures.json`). Les noms ci-dessous renvoient à ce dossier.

## 1. Méthode et limites

- `npm run build` réussi ; captures sur le serveur de démo (page d'accueil : `?accueil`, sans données), Chrome headless piloté par le protocole DevTools, viewport émulé à 1440, 1024, 390 et 320 px (largeur réelle contrôlée), mouvements réduits, rosters fictifs ajoutés au navigateur.
- `scrollWidth` égal à la largeur de fenêtre sur les 10 pages aux 4 tailles (40 mesures). Cette mesure ne voit pas l'intérieur de la page d'accueil, qui défile à part (voir D1-5).
- 46 PNG et 1 PDF relus à l'oeil. Le reste n'a servi qu'aux mesures ou n'a pas été ouvert.
- Artefacts de capture, **pas des défauts** : en pleine page, la barre latérale et le ciel s'arrêtent à la hauteur du premier écran ; les tranches `accueil_*_N` montrent le tableau de bord sous l'accueil (utiliser `accueil-haut_*`).

## 2. Défauts anciens

| Défaut | État | Preuve |
|---|---|---|
| Fil d'Ariane tronqué à 1024 | **Encore vrai** | Titre à 35 px sur 100 (« Vu… ») : `vue_1024_1`, `rosters_1024_1` ; aussi Audiences, Par chaîne, Par jeu. Entier à 1023, 1100, 1152, 1280 (et à 1280 avec alerte) |
| Barre « Période » qui dépasse de 1 px à 320 | **Réglé (non reproduit)** | Barre principale de 16 à 279 px dans une zone de 16 à 304, sur 7 pages ; second sélecteur des Rosters : 16 à 304, pile |
| Barres du bloc raid très courtes à 390 | **Encore vrai, pire à 320** | Piste de 13 px à 390, **0 px à 320** (243 px à 1024) : `chaine_390_3`, `chaine_320_4` |
| Titre du chevauchement seul en bas de page (PDF mensuel) | **Encore vrai** | PDF **rendu** par `rapport-mensuel.mjs` sur une base factice locale : titre et ligne de couverture seuls en bas de page pour 3, 4, 5, 6 et 10 chaînes ; correct pour 2, 8, 12, 16. `pdf-mensuel_4-chaines.pdf`. Cause lue dans le code : `table { break-inside: avoid }` sans lien avec le titre |
| Boutons PDF et CSV des rosters qui débordent à 1024 | **Réglé** | À 1024, PDF 443 à 518 et CSV 526 à 603 dans une carte de 276 à 628 ; contenus aussi à 320, 390, 768, 1100, 1440 |
| Colonne de commandes de la Carte plus grande que la zone réservée | **Encore vrai (géométrie), sans recouvrement vu** | Colonne : 56 px depuis le bord droit et bas à 337 px ; réserve du moteur : 50 × 286. Aucun nom ni planète dessous en démo. Cas avec bouton « Remettre » (réserve 324) non mesuré. Les « 372 à 412 px » notés le 04/12 sont une hauteur ; non retrouvés ici |
| Légende dépliée sur des planètes à 1024 | **Encore vrai** à 1024 × 768 | 4 planètes sur 8 touchées et 3 noms dessous (etoiles, zerator, jbzz) : `carte-mesure768_1024`. Rien à 1024 × 1366, 1280 × 800, 1440 × 900 |

## 3. Écarts à la charte (`DESIGN.md`), vus à l'écran

C = constat, H = hypothèse, G = goût.

| Sujet | Pages | Type | Écart | Preuve |
|---|---|---|---|---|
| Cibles mobiles, 48 px (§7) | toutes | C | À 390, éléments sous 48 px de haut : Par chaîne 61, Vue 54, Rosters 35, Audiences 29, Réglages 26, Clip 23, Chat 22, Par jeu 4, Accueil 4, Carte 1. « Période » 32, segments 24, puces de chaînes 34, boutons « i » 12. Zones tactiles élargies non contrôlées | `mesures.json`, `rosters_320_1` |
| Cibles bureau, 36 à 40 px (§7) | toutes sauf Carte | C | « Période » 32, segments 24, ancres d'Audiences 28, filtres 31, Modifier et Supprimer d'un roster 28, PDF et CSV 32 | `mesures.json`, `rosters_1440_1` |
| Boutons et onglets (§7) | toutes | C | Hauteurs 24, 28, 31, 32, 34, 36, 40, 48 ; rayons 8, 10, 12 et pilule ; au moins quatre styles de sélecteur | `rosters_1440_1`, `audiences_1440_1`, `vue_1440_1` |
| Cartes, rayon 16 à 24 (§7) | Vue, Par chaîne, Audiences, Par jeu, Chat, Clip, Réglages | C | Carte courante à 14 px ; Rosters 16 avec blocs internes à 12 ; hero 24 | `mesures.json` |
| Surfaces et palette (§4) | toutes sauf hero de la Vue et Carte | C | Cartes gris neutre presque noir, peu de `deep-space` ou `orbit-surface` | `rosters_1440_1`, `chat_1440_1` |
| Ciel sous le texte (§5) | Par jeu, Audiences | C | Des étoiles passent derrière des notes de méthode (les tableaux sont opaques) | `jeu_1440`, `audiences_1440_1` |
| Badges | Par chaîne | C | « LIVE » vert en capitales dans les recommandations, « Live » et « En direct » rouges ailleurs | `chaine_390_3`, `chaine_390_1` |
| États vide, erreur, chargement (§7) | Audiences, Vue, Par chaîne, Rosters | C | Vide : cadre pointillé, ou icône et titre (Rosters). Erreur des Rosters en texte ordinaire, sans signe. Chargement en texte seul | `etat-audvide_1440_1`, `etat-rostersvide_390`, `etat-rosterserreur_1440`, `etat-direct-chargement_1440` |
| Titres de section | Audiences, Réglages | C | H2 de 19 px avec tuile d'icône (Audiences), 15 px ailleurs ; en-têtes à icône dans Réglages | `audiences_1440_1`, `reglages_1440_1` |
| Zéros sans base | Vue | H | « 0 » à côté de « — » sans aucun relevé : peut se lire comme une mesure (badge « Données incomplètes » présent) | `etat-sansbase_1440_1` |
| Tables sur mobile (§10) | Vue, Par chaîne, Audiences, Par jeu, Clip | H | Colonnes hors écran derrière un fondu (jusqu'à 978 px pour 286) ; voulu, mais proche de « rogné » | `jeu_390_1`, `clip_390_1` |
| Planète hors ligne | Vue | C | Les chaînes hors ligne gardent une planète aussi vive que les autres (P7) | `vue_1440_2`, `vue_1440_3` |
| Page d'accueil | Accueil | C | Aucun élément Bubble 3D ni Soft 3D de la charte (prévu en D8) | `accueil-haut_1440` |
| Décor et vides | Vue, Rosters, Réglages | G | Soft 3D sur la seule Vue ; cartes de roster étirées avec du vide ; Réglages en colonne étroite à 1440 | `vue_1440_1`, `rosters_1440_1` |

Conforme sur ce qui a été mesuré : titres de pages en images laquées (Carte exclue, voulu) ; aucun libellé en capitales espacées par CSS ; à 1440 (Vue, Audiences, Par chaîne, Rosters, Réglages) aucun texte actif sous 4,5:1 (plus bas : 4,59, « Nouveau roster »), estimation qui ignore dégradés et images ; un bouton désactivé à 2,3. Petits textes : 47 éléments sous 11 px sur Audiences à 390.

## 4. Liste fermée proposée

Gravité : H haute, M moyenne, B basse. Travail : S ou M. « choix » = décision de l'utilisateur avant de coder.

### D1 · défauts, sans choix de design

| N° | Page, taille | Défaut | Preuve | Grav. | Travail |
|---|---|---|---|---|---|
| D1-1 | Audiences, 320, 390, 1024, 1152 | Noms de chaînes illisibles dans les paires et les trajets : disparus à 320, « x… » à 390 et 1024 (24 noms coupés sur 35 à 320 et 1024, 21 à 390, 4 à 1152, 0 à 768 et 1280) | `audiences_320_2`, `audiences_390_2`, `audiences_1024_2` | H | S |
| D1-2 | Par chaîne, 320, 390 | Barres des recommandations de raid : 0 et 13 px (`MeterList`, partagé : contrôler ses autres usages) | `chaine_320_4`, `chaine_390_3` | H | S |
| D1-3 | En-tête, 1024 à moins de 1100 | Nom de la page tronqué dans le fil d'Ariane | `vue_1024_1` | H | S |
| D1-4 | PDF mensuel | Titre du chevauchement seul en bas de page (`scripts/rapport-mensuel.mjs`, hors des fichiers prévus pour D1) | `pdf-mensuel_4-chaines.pdf` | M | S |
| D1-5 | Accueil, 320 | Le bouton d'en-tête dépasse : droite à 325 px | `accueil-haut_320` | M | S |
| D1-6 | Carte, bureau | Réserve du moteur à aligner sur la colonne (`legacy.js`) | mesure §2 | B | S |
| D1-7 | Rosters, 320 | Libellés « 7 jours », « 30 jours » coupés en deux lignes | `rosters_320_1` | B | S |
| D1-8 | Vue, 390 | Titre « Jour par jour » sur deux lignes, sélecteurs empilés à côté | `vue_390_2` | B | S |
| D1-9 | Carte, 1024 × 768 | **choix** : légende à la première visite (repliée sur écran étroit ou bas, ou place réservée par le moteur) | `carte-mesure768_1024` | M | S |

### D2 · composants communs (maquette d'abord)

| N° | Portée, taille | Ligne | Preuve | Grav. | Travail |
|---|---|---|---|---|---|
| D2-1 | toutes, 320 et 390 | **choix** d'apparence : cibles à 48 px (décidées) sur sélecteurs, puces, boutons « i » | §3 | H | M |
| D2-2 | toutes, bureau | **choix** : un seul sélecteur segmenté et une échelle de boutons à 36 ou 40 px | §3 | M | M |
| D2-3 | toutes | **choix** : carte (rayon 16 à 24, surface de la palette) | §3 | M | M |
| D2-4 | Audiences, Vue, Chaîne, Rosters | **choix** : états vide, erreur, chargement communs | §3 | M | M |
| D2-5 | Par chaîne | Badge de direct unique | `chaine_390_3` | B | S |
| D2-6 | Par jeu, Audiences | **choix** : étoiles sous les notes de méthode (fond, ou ciel atténué) | `jeu_1440` | B | S |

### D3 · Par chaîne

| N° | Taille | Ligne | Preuve | Grav. | Travail |
|---|---|---|---|---|---|
| D3-1 | toutes | **choix** : hiérarchie et longueur (5 426 px à 1440, 8 681 à 390, 9 375 à 320) ; repli de sections ou non | `mesures.json` | M | M |
| D3-2 | 320, 390 | **choix** : « Changements de jeu » (778 px pour 286 à 320) en défilement ou en liste | `chaine_320_4` | M | S |
| D3-3 | 320 | Pseudo long coupé dans les échanges de raids | `chaine_320_4` | B | S |

### D4 · Audiences et Rosters (après le 8/12)

| N° | Taille | Ligne | Preuve | Grav. | Travail |
|---|---|---|---|---|---|
| D4-1 | Audiences, 320 et 390 | **choix** : filtre « Viewers » étalé sur trois lignes | `audiences_320_2` | M | S |
| D4-2 | Audiences | Titres de section alignés sur les autres pages | `audiences_1440_1` | B | S |
| D4-3 | Rosters | Actions de carte (28 à 32 px) et erreur de chevauchement visible, après D2 | `etat-rosterserreur_1440` | M | S |
| D4-4 | Rosters, PDF, rapport | **choix** : graphique de chevauchement | idée déjà au plan | M | M |

### D5 · bas de la Vue d'ensemble

| N° | Taille | Ligne | Preuve | Grav. | Travail |
|---|---|---|---|---|---|
| D5-1 | toutes | Charte appliquée sous le hero (cartes, sélecteurs), après D2 | `vue_1440_2`, `vue_1440_3` | M | M |
| D5-2 | 320, 390, 1024 | **choix** : tables « jeux » et « streamers montants » en défilement (389 et 369 px pour 350 à 1024) | `vue_390_2` | M | S |
| D5-3 | sans base | **choix** : « 0 » ou « — » quand rien n'est relevé (toucherait `legacy.js` ou l'affichage) | `etat-sansbase_1440_1` | M | S |

### D6 · Par jeu, Chat, Clip, Réglages, planète endormie

| N° | Page, taille | Ligne | Preuve | Grav. | Travail |
|---|---|---|---|---|---|
| D6-1 | Par jeu, Clip, 320 à 1024 | **choix** : tables en défilement (Clip : 883 px pour 718 à 1024) ou en liste | `jeu_390_1`, `clip_390_1` | M | M |
| D6-2 | Vue, hors ligne | **choix** d'apparence : planète endormie | `vue_1440_3` | M | S |
| D6-3 | Réglages, mobile | Boutons à 32 px, champ à 36, après D2 | `reglages_320_1` | M | S |
| D6-4 | Clip | Planète et nom décalés vers le haut dans la ligne | `clip_1440` | B | S |
| D6-5 | Chat | Charte appliquée après D2 ; aucun défaut propre relevé sur les captures lues | `chat_1440_1`, `chat_390_2` | B | S |

## 5. Non vérifié

Vraies données, vrai téléphone, Firefox, Safari, lecteur d'écran, clavier, survol et focus, performance ; fenêtres modales, tiroir mobile, menu, aide et fiche de la Carte ; intro ; périodes « 7 jours », « 30 jours » et « Tout » ; PDF d'un roster (impression du navigateur, non rendu ; le code ne bloque pas la coupure de son tableau) ; colonne de la Carte avec des chaînes déplacées ; plus de 4 rosters ou 8 chaînes sur la Carte.
