# Captures de référence C0 (démo uniquement)

Serveur Vite de dev, http://localhost:5173, jeu de données démo, 02/12/2026. 50 PNG. Chaque capture montre le haut de la page (viewport), pas la page entière.
Outils : Chrome headless (desktop 1440 et 1280) ; Playwright (768, 390, 320 et navigation : Chrome headless élargit les petites fenêtres et rogne la capture, ce qui donnait de faux débordements).

| Fichier | URL démo | Viewport | État | Date | Anomalies constatées |
|---|---|---|---|---|---|
| audiences_1280x800.png | ?demo=audiences | 1280x800 | audiences | 02/12/2026 | RAS visible |
| audiences_1440x900.png | ?demo=audiences | 1440x900 | audiences | 02/12/2026 | RAS visible |
| audiences_320x720.png | ?demo=audiences | 320x720 | audiences | 02/12/2026 | Pastille de statut tronquée (« En… ») ; le gros « 96 % » rejette le texte dans une colonne de 1 à 2 mots par ligne (7 lignes) ; le sélecteur Période touche le bord droit [relecture complément] |
| audiences_390x844.png | ?demo=audiences | 390x844 | audiences | 02/12/2026 | RAS visible |
| audiences_768x1024.png | ?demo=audiences | 768x1024 | audiences | 02/12/2026 | Même chevauchement d'en-tête qu'en ?demo : fil d'Ariane (« Overlap / / Période : Aujourd'h… ») sous la pastille « Collecteur en ligne » [relecture complément] |
| audiences-byday3_1280x800.png | ?demo=audiences&byday=3 | 1280x800 | audiences-byday3 | 02/12/2026 | RAS visible |
| audiences-byday3_1440x900.png | ?demo=audiences&byday=3 | 1440x900 | audiences-byday3 | 02/12/2026 | RAS visible |
| audiences-byday3_320x720.png | ?demo=audiences&byday=3 | 320x720 | audiences-byday3 | 02/12/2026 | RAS visible |
| audiences-byday3_390x844.png | ?demo=audiences&byday=3 | 390x844 | audiences-byday3 | 02/12/2026 | RAS visible |
| audiences-byday3_768x1024.png | ?demo=audiences&byday=3 | 768x1024 | audiences-byday3 | 02/12/2026 | Même chevauchement d'en-tête qu'audiences_768 ; haut de page identique à audiences (la différence byday=3 est plus bas) [relecture complément] |
| byday-non_1440x900.png | ?demo=audiences&byday=non | 1440x900 | byday-non | 02/12/2026 | RAS visible |
| byday-non_390x844.png | ?demo=audiences&byday=non | 390x844 | byday-non | 02/12/2026 | RAS visible |
| channel_1440x900.png | ?demo=channel | 1440x900 | channel | 02/12/2026 | RAS visible |
| channel_390x844.png | ?demo=channel | 390x844 | channel | 02/12/2026 | RAS visible |
| chat_1440x900.png | ?demo=chat | 1440x900 | chat | 02/12/2026 | RAS visible |
| chat_390x844.png | ?demo=chat | 390x844 | chat | 02/12/2026 | RAS visible |
| clip_1440x900.png | ?demo=clip | 1440x900 | clip | 02/12/2026 | RAS visible |
| clip_390x844.png | ?demo=clip | 390x844 | clip | 02/12/2026 | RAS visible |
| demo_1280x800.png | ?demo | 1280x800 | demo | 02/12/2026 | RAS visible |
| demo_1440x900.png | ?demo | 1440x900 | demo | 02/12/2026 | RAS visible |
| demo_320x720.png | ?demo | 320x720 | demo | 02/12/2026 | Cartes KPI en 1 colonne ; pastille de statut réduite à un point ; le sélecteur Période (« 30 jours ») dépasse le bord droit de la colonne de contenu [relecture complément] |
| demo_390x844.png | ?demo | 390x844 | demo | 02/12/2026 | RAS visible |
| demo_768x1024.png | ?demo | 768x1024 | demo | 02/12/2026 | En-tête : fil d'Ariane chevauche la pastille « Collecteur en ligne » (« Overlap / / Période : Aujourd'h… ») |
| echanges-erreur_1440x900.png | ?demo=channel&echanges=erreur | 1440x900 | echanges-erreur | 02/12/2026 | État d'erreur non visible dans la partie haute capturée (bloc sous la ligne de flottaison) ; capturé dans complements/echanges-erreur-bloc_* |
| echanges-erreur_390x844.png | ?demo=channel&echanges=erreur | 390x844 | echanges-erreur | 02/12/2026 | RAS visible |
| echanges-vide_1440x900.png | ?demo=channel&echanges=vide | 1440x900 | echanges-vide | 02/12/2026 | RAS visible |
| echanges-vide_390x844.png | ?demo=channel&echanges=vide | 390x844 | echanges-vide | 02/12/2026 | RAS visible |
| game_1440x900.png | ?demo=game | 1440x900 | game | 02/12/2026 | RAS visible |
| game_390x844.png | ?demo=game | 390x844 | game | 02/12/2026 | RAS visible |
| map_1280x800.png | ?demo=map | 1280x800 | map | 02/12/2026 | RAS visible |
| map_1440x900.png | ?demo=map | 1440x900 | map | 02/12/2026 | Couture horizontale visible vers y≈790 : la bande basse du fond est plus claire que le reste [relecture complément] |
| map_320x720.png | ?demo=map | 320x720 | map | 02/12/2026 | RAS visible |
| map_390x844.png | ?demo=map | 390x844 | map | 02/12/2026 | Pastille de statut sur 3 lignes, recouvre en partie la carte |
| map_768x1024.png | ?demo=map | 768x1024 | map | 02/12/2026 | RAS visible |
| nav-sidebar_1440x900.png | ?demo | 1440x900 | nav-sidebar | 02/12/2026 | RAS visible |
| nav-tiroir-ferme_390x844.png | ?demo | 390x844 | nav-tiroir-ferme | 02/12/2026 | RAS visible |
| nav-tiroir-ouvert_390x844.png | ?demo (clic sur Ouvrir la navigation) | 390x844 | nav-tiroir-ouvert | 02/12/2026 | RAS visible |
| raids-bande2_1280x800.png | ?demo&raidsbande=2 | 1280x800 | raids-bande2 | 02/12/2026 | RAS visible |
| raids-bande2_1440x900.png | ?demo&raidsbande=2 | 1440x900 | raids-bande2 | 02/12/2026 | Bandeau des raids non visible dans le haut de page (rendu identique à ?demo) : normal, il est placé sous « Jour par jour » (~1070 px de haut à 1440) ; voir complements/bandeau-*. Pas une anomalie [correction complément] |
| raids-bande2_320x720.png | ?demo&raidsbande=2 | 320x720 | raids-bande2 | 02/12/2026 | RAS visible |
| raids-bande2_390x844.png | ?demo&raidsbande=2 | 390x844 | raids-bande2 | 02/12/2026 | RAS visible |
| raids-bande2_768x1024.png | ?demo&raidsbande=2 | 768x1024 | raids-bande2 | 02/12/2026 | RAS visible |
| raids-vide_1440x900.png | ?demo=channel&raids=vide | 1440x900 | raids-vide | 02/12/2026 | CAPTURE SANS OBJET : `raids=vide` n'agit pas sur la page Par chaîne (rendu identique à ?demo=channel) ; le paramètre agit sur le bloc « Elles ont raidé tes chaînes » de Réglages (demo.ts:736), voir complements/settings-raids-vide_1440x900.png [correction complément] |
| raids-vide_390x844.png | ?demo=channel&raids=vide | 390x844 | raids-vide | 02/12/2026 | CAPTURE SANS OBJET, même raison [correction complément] |
| rosters_1440x900.png | ?demo=rosters | 1440x900 | rosters | 02/12/2026 | RAS visible |
| rosters_390x844.png | ?demo=rosters | 390x844 | rosters | 02/12/2026 | RAS visible |
| settings_1440x900.png | ?demo=settings | 1440x900 | settings | 02/12/2026 | RAS visible |
| settings_390x844.png | ?demo=settings | 390x844 | settings | 02/12/2026 | RAS visible |
| settings-longue-liste_1440x900.png | ?demo=settings&chaines=40 | 1440x900 | settings-longue-liste | 02/12/2026 | RAS visible |
| settings-longue-liste_390x844.png | ?demo=settings&chaines=40 | 390x844 | settings-longue-liste | 02/12/2026 | Anomalie invalidée : « 40 chaînes ajoutées » (nouvelles) et « 44 chaînes suivies » (4 déjà présentes + 40) sont cohérents, effet de la démo [correction complément] |

## Non réalisé / limites
- Aucun état « vide / erreur / liste longue » global : seuls existent aids=vide, echanges=vide|erreur, yday=non, chaines=40 (capturés à 1440 et 390 pour les pages channel/settings/audiences). Les blocs raids et échanges sont sous la ligne de flottaison : leurs états ne sont pas visibles dans ces captures (pas de capture pleine page).
- Pages channel, chat, clip, game, rosters, settings : 1440x900 et 390x844 seulement (demandé). 1280, 768 et 320 seulement pour ?demo, audiences, audiences-byday3, map, raids-bande2 (1280 via Chrome ; 320/768 via Playwright pour ces scénarios).
- Variantes aidsbande=0|anciens, hover, live, echanges=base|recus|..., ilan, ang non capturées.
- Animations et WebGL (ciel, Carte) peuvent différer d'un vrai navigateur. Pages d'accueil et intro absentes en démo.
- Aucun test clavier, lecteur d'écran, contraste mesuré ou performance n'a été exécuté. Anomalies = constats visuels sur les images lues (une partie seulement a été relue une par une).

## Compléments (02/12/2026, dossier `complements/`, 55 PNG)
Outil : Playwright (Chromium, barre de défilement classique de 10 px : la largeur utile à « 390 » est 380). Serveur Vite de dev, démo uniquement. Chaque fichier : `<nom>_<largeur>x<hauteur>.png` ; les blocs sont capturés après défilement jusqu'à leur titre, au viewport indiqué.

### Pleines pages (`pleine-*`)
- 1440x900 : `pleine-demo` (5083 px), `pleine-audiences` (3317), `pleine-audiences-byday3` (3317), `pleine-channel` (5393), `pleine-rosters` (932), `pleine-settings` (2588).
- 390x844 : `pleine-demo_part1` et `_part2` (10 440 px découpés en 2), `pleine-audiences` (5509), `pleine-audiences-byday3` (5509).
- Artefact de capture : en pleine page la barre latérale (hauteur 100 vh) s'arrête à la première hauteur d'écran ; le reste de la colonne est vide. Ce n'est pas un défaut de la page.
- Les images très hautes sont réduites à la lecture : les détails fins se lisent mieux dans les captures de blocs.

### Bandeau « Raids reçus »
- Il existe. Composant `app/src/components/overview/raid-ticker.tsx`, monté en `overview.tsx:284`, entre « Jour par jour » et « En ce moment » : sur la Vue d'ensemble seulement, sous la ligne de flottaison (≈ 1070 px de haut à 1440, ≈ 2800 px à 390). Il ne se voit donc pas dans les captures du haut de page.
- Paramètre (`app/src/dev/demo.ts:23-35`) : `?demo&raidsbande=N` garde N raids (5 par défaut ; ≥ SCROLL_FROM déclenche le défilement et le bouton pause), `=0` supprime le bandeau (`raid-ticker.tsx:33`, composant masqué si aucune ligne), `=anciens` affiche les 5 raids avec la mention « les derniers, aucun aujourd'hui ».
- Fichiers : `bandeau-defaut`, `bandeau-2raids`, `bandeau-anciens` (1440 et 390), `bandeau-0-absent-zone_1440` (même zone sans bandeau ; vérifié : aucun titre « Raids reçus » dans la page).
- Constats : avec 5 raids le texte défile, le cadrage fige un instant où le premier raid est coupé par le fondu (« …oiles 4 120 viewers », « Raideur inconnu… ») ; avec 2 raids à 1440 un petit contrôle vertical (flèches haut/bas) apparaît à droite du bandeau, et à 390 une barre de défilement horizontale native est visible sous la ligne.

### États d'erreur et vide (blocs)
- `echanges-erreur-bloc`, `echanges-vide-bloc` (1440 et 390), `byday-non-bloc` (1440 et 390).
- `?demo=channel&raids=vide` et `&raids=non` n'ont AUCUN effet sur la page Par chaîne : ils pilotent le bloc « Elles ont raidé tes chaînes » de Réglages (`demo.ts:735-741`, `raid-suggestions.tsx`). Captures : `settings-raids-vide_1440x900`, `settings-raids-non_1440x900`. Les anciens `raids-vide_*` de l'INDEX sont donc sans objet (signalé ci-dessus).
- `?demo=audiences&byday=non` : la carte n'affiche que « Aujourd'hui, en cours », sans message d'erreur ni de vide (comportement prévu : sans `byDay`, seule la journée en cours).
- Variantes à 1440x900 : `echanges-base|recus|envoyes|non|lent-bloc` ; `bilan-vide|ecartes|local|absent|refus|erreur|lent-bloc` ; `live-encours|termine|plusieurs|veille|debut|fin|aucun|jamais|sansreleve` ; `lives-non|local|vide` ; `hover-0.4` (infobulle visible sur « Messages par minute » dans la Vue d'ensemble) ; `rang-defaut|non|filtre-stat` (le rang d'implication est dans la carte « Écrivent chaque minute » de Par chaîne : « 3e sur 42 », « non classée… », « 1re sur 12 (filtre Francophones) »).
- Paramètre sans effet visible : `echanges=non` montre « demandent la base Supabase… » (effet visible) ; `echanges=base` montre le texte « Aucun raid lu sur les 30 derniers jours… » (effet visible). Aucun paramètre de cette liste n'est resté sans effet, sauf `raids=vide|non` sur Par chaîne (voir plus haut).

### Écart 40 / 44 (Réglages, `?demo=settings&chaines=40`)
Pas un défaut. `demo.ts:753-755` appelle `window.addChanList` avec 40 chaînes fictives ; la démo part de 4 chaînes (etoiles, gotaga, kamet0, xari). `legacy.js:2252-2254` (mode local) compte les nouvelles chaînes (`added`) et écrit « 40 chaînes ajoutées. Elles seront écoutées au prochain « Démarrer l'écoute ». » ; `settings.tsx:279-285` (`Quota`) affiche `cfg.chans.length` = 44. Un seul message est un compte de nouveautés, l'autre un total.

### Relecture
- 99 PNG relus avec l'outil Read : 45 des 50 premiers + 54 des 55 compléments (non relu : `rang-defaut-stat`, identique en structure aux deux autres). Six captures complémentaires intermédiaires (rang-non/rang-filtre sur la mauvaise zone, raids-vide-bloc et raids-vide-recommandations en 1440 et 390) ont été lues puis supprimées car sans objet.
- Non relus (doublons de 1440 ou 768) : `audiences_1280x800`, `audiences-byday3_1280x800`, `demo_1280x800`, `map_1280x800`, `raids-bande2_1280x800`.
- Anomalies nouvelles non portées dans le tableau (captures complémentaires) :
  - `jour-par-jour-mobile_390x844` : à 390, le bloc « Jour par jour » est écrasé : les valeurs (« 55 821 52 950 48 300 », « 26 896 28 903… », « 449 k 482 k… ») et les libellés de jours (« ven.sam dim.lun. mar. ») se chevauchent, « pas de données » déborde de la colonne.
  - `pleine-channel_1440x900`, `echanges-*`, `bilan-*` ne montrent pas d'autre défaut ; mais l'historique de Par chaîne (« Viewers (pic et moyenne par jour) » et « Viewers actifs par jour ») a des étiquettes d'axe qui se touchent à 1440 (« lun. 2 nov.lun. 9 nov. », « mar. 24 nov.mar. 1 déc. »).
  - `pleine-audiences_390x844` : `body.scrollWidth` vaut 404 pour une largeur utile de 380 (contenu plus large que l'écran, masqué par le débordement horizontal) ; le tableau « Chaîne par chaîne », la matrice « Entre chaînes » et « Raids reçus » sont rognés à droite.
  - `echanges-*` et `raids-vide-recommandations` (supprimé) : à 390, les barres de « Recommandations de raid » se réduisent à un petit trait, la ligne « LIVE · 612 passés… » passe sous la barre.
  - `pleine-rosters_1440x900` : la page est plus courte que l'écran (932 px), bande noire sous le contenu à gauche de la barre latérale ; artefact de capture probable.
