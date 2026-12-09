# B3D-6 : titres de pages « C1+ » (prototype de style)

Rien de l'application n'importe ce dossier, il n'est ni compilé ni embarqué dans `twitch-overlap.html`. **Depuis le 03/12, il est versionné sur `main` comme source des titres de pages** : les images de `app/src/assets/titres/` sortent de `serie_b.py` depuis le tableau de bord 2.0.28 (celles de la 2.0.27 sortaient de `serie_c1.py`, vérifié alors depuis `main` sur « Chat » et « Rosters », identiques octet pour octet).

Le 03/12, **l'utilisateur a choisi la variante C1** de B3D-5 (lettrage Leckerli One en bloc extrudé, laqué réfléchissant, dégradé violet vers cyan : Orbit Purple, Nebula Purple, Dream Cyan, `DESIGN.md` §4) comme futur style des titres de pages, et demandé de l'affiner. Ses envies : « un effet réfléchissant sur la surface (volume et aspect graphique très identifiable) », « l'aspect gonflé me dérange », « un dégradé de couleur qui reflète l'ambiance du site », « les typos de base sont trop basiques ». Un titre entier = une image rendue dans Blender, jamais dans la Carte (pas de titre « Carte »). Les quatre variantes de B3D-5 (A1, A2, B1, C1) restent dans l'historique git (commit `e508c0b`).

## Deux propositions

| Variante | Idée |
|---|---|
| `c1p` **C1+** (proposition) | face saturée, un peu éclaircie vers le haut, reflets blancs très contrastés |
| `c1c` **C1+ clair** (alternative) | face très claire (lavande, rose, bleu glacier), chanfrein plus marqué ; texte plus lumineux, reflets et couleur moins forts |

## Ce qui change par rapport à C1

| Défaut de C1 | Traitement |
|---|---|
| Lettres brouillées par la tranche | `geometrie.py` : le mot est **une seule forme**, union exacte des contours des lettres (liaisons soudées, une seule tranche, aucun biseau interne) ; espacement naturel du script (100 % au lieu de 110 %), blanc entre les mots réduit de 0,035 em ; fentes de moins de 0,014 em fermées ; extrusion ramenée de 0,26 à 0,16 em et lacet de 22 à 19 degrés |
| Face sombre | couleur de face portée par la matière elle-même (émission), voile de lumière en OKLab (la clarté monte, la saturation reste), plus fort vers le haut avec une ligne d'horizon ondulée |
| Reflets qui ne suivent pas les courbes | deux reflets **peints dans la matière** à distance constante du bord, dont la largeur suit l'orientation du bord (trait de pinceau qui s'effile) : un large en haut à gauche, un fin en bas à droite ; plus les filets physiques du chanfrein (boîtes à lumière à l'infini). Les cartes de reflet droites de C1 sont supprimées |
| Ombre lourde et diagonale | plus de plan ni de soleil : ombre ajoutée après le rendu (silhouette décalée surtout vers le bas, floutée, alpha 0,34 au plus), sans bruit ni lueur |

Choix à connaître : **les deux reflets principaux sont dessinés, pas tracés par les rayons**. C'est ce qui garantit qu'ils sont sur chaque lettre et qu'ils en suivent la forme (à la manière d'un lettrage laqué peint, références Star et Munki) ; le vernis, le chanfrein et la tranche restent calculés par Cycles. Si l'angle ou la police changent, les reflets suivent seuls.

## Fichiers

| Fichier | Rôle |
|---|---|
| `titres_laques_2.py` | réglages, matières, texture de face, caméra, rendu, ombre, export, manifeste |
| `geometrie.py` | contours des lettres, union, distance au contour, solide à chanfrein |
| `reference_c1.py` | le C1 de B3D-5 tel quel, sur les quatre titres (pour comparer) |
| `titres.json` | la série (neuf titres) et le lot (quatre titres) |
| `mesurer.py` | luminance et contraste de la face, reflets par lettre, ombre, alignement |
| `construire.mjs`, `gabarit.html`, `jugements.json` | page `comparaison.html` (autonome, `file://`) |

## Rejouer

La police est à placer dans `police/` (ignoré par git). Source : `https://raw.githubusercontent.com/google/fonts/main/ofl/leckerlione/LeckerliOne-Regular.ttf`, 43 212 octets, SHA-256 `3F38ED99A07AB426EAA64C7D5773850A5DC8E6719B03125EFCE2CFBC82B083D7`, SIL Open Font License 1.1 (Gesine Todt, noms réservés « Leckerli » et « Leckerli One » ; la licence ne s'applique pas aux documents créés avec la police, et les titres sont des images de textes fixes : lecture courante, non vérifiée auprès d'un juriste). Pour B3D-6, copiée depuis le worktree `b3d-5`, sans téléchargement.

Depuis la racine du dépôt (Git Bash) :

```
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
D=app/src/dev/titres-laques-2
"$B" --background --factory-startup --python $D/titres_laques_2.py     # quatre titres, deux variantes
"$B" --background --factory-startup --python $D/reference_c1.py        # C1 de B3D-5 sur les mêmes titres
"/c/Program Files/Blender Foundation/Blender 5.3/5.3/python/bin/python.exe" $D/mesurer.py
node $D/construire.mjs                                                  # écrit $D/comparaison.html
```

Comparer deux rejeux complets : refaire les deux rendus avec `TL_SORTIE=<autre dossier>`, puis `node $D/construire.mjs --comparer <autre dossier>`.

Variables : `TL_TITRES=audiences,reglages` (ou `tous`), `TL_TEXTES="Mon titre|Autre"` (textes hors liste), `TL_VARIANTES=c1p`, `TL_APERCU=1` (16 échantillons, aperçu à plat sur le fond, quelques secondes par titre), `TL_SORTIE=<dossier>`, `TL_FILS=<n>` (limiter les fils de calcul).

## Rendre la série complète (non faite à pleine qualité dans ce lot)

```
TL_TITRES=tous TL_VARIANTES=c1p "$B" --background --factory-startup --python app/src/dev/titres-laques-2/titres_laques_2.py
```

Neuf titres : Vue d'ensemble, Audiences, Rosters, Par chaîne, Par jeu, Chat, Clip, Réglages, et la marque Overlap. Durée estimée : 4 à 5 minutes (voir « Mesures »). La géométrie des neuf titres a été construite et rendue en aperçu basse qualité sans erreur. À regarder au rendu final : le « o » script de Leckerli One (Rosters) garde sa boucle intérieure, avec une petite encoche sombre en haut à droite.

## Manifeste (`rendus/manifeste.json`)

Pour chaque variante : `ppe` (px par em à 2x, **le même pour tous les titres**, fixé par « Vue d'ensemble »), `capitale` et `hauteur_x` (px à 2x). Pour chaque titre : `w`, `h`, `ligne_de_base` (px depuis le haut de l'image), `encre` (boîte des lettres sans l'ombre), `marges` (gauche, haut, droite, bas), `lettres` (abscisses de chaque lettre), poids. Le composant aligne les titres en décalant chaque image de `-ligne_de_base / 2` px CSS par rapport à la ligne de base voulue, et de `-marges.gauche / 2` horizontalement. Pour une autre taille d'affichage, multiplier tout par le même facteur (ne pas redimensionner à largeur fixe : la hauteur de capitale changerait d'un titre à l'autre).

## Pièges rencontrés

- `studio.exr` (environnement de Blender) semait des points clairs sur le chanfrein : supprimé, le monde est noir avec trois boîtes à lumière.
- Le champ de distance remplace le biseau de courbe de Blender : plus de pointes aux cuspides ni de biseaux qui se croisent aux liaisons. Les normales sont calculées sur la distance lissée.
- Un mélange de la couleur avec du blanc délavait le cyan : l'éclaircissement se fait en OKLab, et moins fort sur les teintes déjà claires.
- Des bandes de reflet droites et obliques en plus de la ligne d'horizon faisaient croire à des taches de couleur : retirées.
- Dans Git Bash via l'outil d'agent, `\\` dans un « heredoc » devient `\` : écrire les scripts de retouche dans des fichiers.

## Mesures de la passe du 03/12

- Durée : un titre à pleine qualité (64 échantillons, processeur seul, Ryzen 5 5500) prend environ 30 s quand la machine est libre (53 s pour deux titres). Les rejeux complets ont tourné à deux en même temps : propositions (4 titres x 2 variantes) 406 et 385 s, référence C1 (4 titres) 561 et 577 s. **Série de neuf titres en C1+ : environ 4 à 5 minutes** sur machine libre, 8 au plus si elle est occupée.
- Poids WebP q80 (Ko de 1024 octets), C1+ : Vue d'ensemble 41,8 (1176 x 178), Par chaîne 28,9 (834 x 180), Réglages 29,3 (696 x 226), Audiences 26,3 (746 x 182). Neuf titres estimés : 227 Ko (q80), 202 Ko (q70).
- Face (plan avant, sur #090914), C1+ contre C1 : luminance moyenne 0,47 contre 0,59 à 0,71 ; zone la plus sombre 0,18 contre 0,13 à 0,15, soit un contraste de 4,3:1 au moins contre 3,4:1. C1+ clair : 0,64 en moyenne, 9,7:1 au moins. **Le critère « moyenne nettement supérieure à C1 » n'est tenu par aucune des deux** : la moyenne de C1 vient d'aplats presque blancs sur 50 à 67 % de sa face.
- Ombre : poids 0,10 contre 0,40 à 0,47 pour C1.
- Alignement (lettre « e » des quatre titres) : écart de 0,08 px en haut et 0,23 px en bas à 2x ; hauteur de capitale 132,3 px à 2x (237,5 px par em).
- Rejeu : deux rejeux complets (propositions et référence), 52 images à l'empreinte SHA-256 identique. La référence C1 redonne octet pour octet les WebP de B3D-5 (« Vue d'ensemble » et « Par chaîne »).
- Verdicts et avis : `jugements.json` et `comparaison.html`.
- Non vérifié : aucun vrai téléphone ni écran à fort ratio de pixels ; le titre n'a pas été essayé dans une page de l'application ni sur un fond clair ; les cinq autres titres de la série n'ont été vus qu'en aperçu basse qualité ; le comptage des reflets par lettre est un indice, le jugement « suivent la forme » est visuel.

## B3D-7 : la série complète en C1

L'utilisateur a finalement gardé **C1 d'origine** (préféré à C1+ et C1+ clair). `serie_c1.py` rend les neuf titres de `titres.json` avec C1 inchangé : il charge `reference_c1.py` tel quel (sans son appel `main()`) et réutilise géométrie, matières, lumières, caméra, graine, ombre, échantillons et WebP 80. Échelle commune : 199,255 px par em à 2x, fixée par « Vue d'ensemble ».

```
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
PY="/c/Program Files/Blender Foundation/Blender 5.3/5.3/python/bin/python.exe"
D=app/src/dev/titres-laques-2
"$B" --background --factory-startup --python $D/serie_c1.py            # rendus/serie-c1/ (TL_SORTIE=<dossier> pour un rejeu ; TL_TITRES=chat,clip)
"$B" --background --factory-startup --python $D/reference_c1.py        # rendus/reference/, les quatre titres de comparaison
"$PY" -B $D/mesurer_serie.py --rejeu <autre dossier>/serie-c1          # rendus/serie-c1/mesures.json (--reference <dossier> au besoin)
node $D/serie.mjs                                                       # serie.html (autonome, non versionné ; --reference <dossier> au besoin)
```

Manifeste `rendus/serie-c1/manifeste.json` (généré, non versionné) : même forme que celui de C1+. `ligne_de_base` est décimale (ligne de base de la police, px à 2x depuis le haut) ; `encre` est la silhouette des lettres, tranche comprise, sans l'ombre (alpha du rendu de masque, fait après l'image) ; `capitale` 110,96 et `hauteur_x` 73,04 px à 2x (contours de la police). Pour chaque lettre, `bas_x` et `bas_em` situent son point le plus bas (contrôle d'alignement) ; `controle` consigne le rognage.

Mesures de la passe du 03/12 :

- Référence : les 4 titres communs (png, webp q80, masque : 12 fichiers) ont la même empreinte SHA-256 que le rendu de `reference_c1.py` (worktree `b3d-6`) ; « Vue d'ensemble » et « Par chaîne » (png, webp) sont aussi identiques à ceux de B3D-5.
- Ligne de base (masques) : écart maximal 0,21 px à 2x entre lettres identiques (16 lettres communes, les 9 titres couverts) ; 66 lettres entre -2,69 et -2,40 px du contour de la police (retrait constant de la face de C1).
- Échelle : hauteur de face du « e » à 0,17 px près (7 titres) ; largeur d'encre moins étendue prévue des lettres à 0,7 px près (9 titres).
- Poids WebP q80 : 207 614 octets pour les 9 (207,6 ko de 1000, 202,7 Ko de 1024) ; de 13,8 ko (Clip) à 37,9 ko (Vue d'ensemble).
- Rejeu : deux rendus complets, 28 fichiers (27 images et le manifeste) identiques.
- Durée : environ 11 minutes pour les 9 titres (665 s et 664 s, processeur seul).
- Rognage : aucune silhouette de lettre hors du recadrage, au moins 98 px entre les lettres et le bord du cadre de rendu. Le voile d'ombre est coupé au bord des images à 12 % d'alpha au plus (comportement de C1).

Limites, vues sur les PNG (aspect de C1 non retouché) : le « o » de « Rosters » peut se lire « œ » (accepté par l'utilisateur, voir plus bas) ; petits points clairs sur les chanfreins de tous les titres (lampes de `studio.exr`) ; faces presque blanches par endroits ; arêtes internes visibles aux liaisons entre lettres. Non vérifié : vrai téléphone, écran à fort ratio de pixels, arrondi des positions décimales par le navigateur, intégration dans l'application, fond clair.

### B3D-7bis : le « o » de « Rosters » (essai NON RETENU)

**Le 03/12, après avoir vu la correction, l'utilisateur garde le « o » d'avant (celui de la police).** `serie_c1.py` le rend de nouveau par défaut ; les essais ne se rejouent qu'à la demande (`TL_FORME_O=ovale TL_ESSAIS_O=origine,bec`). La suite décrit l'essai tel qu'il a été mené.

Après validation de la série, seul ce glyphe, dans ce seul titre, est redessiné (`o_rosters.py`). La police n'a pas de « o » de rechange (aucune substitution GSUB). La forme retenue, `ovale`, remplace le « C » ouvert et sa petite boucle par une boucle fermée à une contre-forme ; le bas, le flanc gauche, le sommet et l'attache vers le « s » sont ceux de la police. Les pièces du « o » sont retirées du maillage de C1 et la nouvelle courbe est extrudée avec les mêmes réglages. `serie_c1.py` rend aussi l'ancien « o » (`c1-rosters-origine-2x`) et l'autre essai (`c1-rosters-bec-2x`, qui garde le bec en haut à droite), rangés dans `essais` du manifeste. La forme `noue` (langue rentrant dans la boucle) a été écartée à l'aperçu : elle ressemblait à une entaille.

Essayer vite : `TL_TITRES=rosters TL_APERCU=1 TL_FORME_O=ovale TL_ESSAIS_O=noue,bec TL_SORTIE=<autre dossier>`. Contrôler : ajouter `--avant <copie de rendus/serie-c1 d'avant la retouche>` à `mesurer_serie.py`.

Mesures : les 8 autres titres (24 fichiers) et l'ancien « Rosters » re-rendu sont identiques (SHA-256) aux images du rendu de B3D-7 (code du commit `93b225e`) ; « Rosters » corrigé garde 588 x 214 et la ligne de base 135,05 ; masque de face différent seulement autour du « o » (833 pixels, boîte x 107 à 182, y 66 à 124, aucun hors des colonnes 88 à 202) ; image différente de plus de 8/255 sur 1 602 pixels, tous dans ces colonnes, 2/255 au plus ailleurs. Neuf webp : 207 638 octets. Rendu de la série complète puis de « Rosters » seul : 34 fichiers identiques. Contrôle du procédé : le « o » de la police reconstruit en courbe redonne le maillage d'origine à 0,00065 em près (0,13 px à 2x, 4 sommets de différence sur 13 414). Non vérifié : lecture par d'autres personnes, vrai téléphone.

## B3D-9 : face cyan unie et bords bleu indigo (variante B retenue)

Demande du 03/12 : plus de dégradé, une couleur unique cyan pour les lettres, un bleu du dégradé pour les bords. Trois bleus essayés (`couleurs_cyan.py`, page `couleurs.html`) ; **l'utilisateur a choisi B, bleu indigo `#3A22A8`, reflets tels quels**. Les titres restent alignés à gauche ; « Overlap » n'est pas rendu. La série est intégrée à l'application depuis le tableau de bord 2.0.28.

Par rapport à C1 (police, géométrie, caméra, échelle, graine et échantillons inchangés) : face sans éclairage diffus, `#75DFF5` émis tel quel ; spéculaire de la face à 0 et vernis à 0,35 (avec les valeurs de C1, la face de « Vue d'ensemble » était presque blanche) ; chanfrein avant, tranche et chanfrein arrière en indigo ; tranche moins vernie ; lampes et cartes de reflet blanches, `studio.exr` désaturé ; émission des lettres vue par la caméra seulement.

```
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
PY="/c/Program Files/Blender Foundation/Blender 5.3/5.3/python/bin/python.exe"
D=app/src/dev/titres-laques-2
"$B" --background --factory-startup --python $D/serie_b.py                 # rendus/serie-b/ et son manifeste.json
TL_SORTIE=<autre dossier> TL_TITRES=audiences,rosters "$B" --background --factory-startup --python $D/serie_b.py   # rejeu
"$PY" -B $D/mesurer_serie.py --rendus $D/rendus/serie-b                    # ligne de base, échelle, rognage
node $D/serie_b.mjs --rejeu <autre dossier>/serie-b                        # empreintes, poids, boîte, serie-b.html (autonome, non versionné)
```

Essai des trois bleus : `couleurs_cyan.py`, puis `mesurer_couleurs.py` et `node couleurs.mjs`.

Mesures de la passe du 03/12 :

- « Vue d'ensemble » et « Par jeu » : png, webp et masque identiques (SHA-256) aux essais B montrés à l'utilisateur. Rejeu d'« Audiences » et « Rosters » : images et entrées du manifeste identiques.
- Ligne de base (masques) : écart maximal 0,21 px à 2x entre lettres identiques (15 lettres communes, 8 titres) ; hauteur de face du « e » à 0,17 px près ; échelle 199,255 px par em.
- Poids WebP q80 : 190 476 octets pour les 8, soit 253 984 en base64 (185 212 octets pour les images C1).
- Boîte commune : encre à 120,21 px au plus au-dessus de la ligne de base et 43,13 au-dessous, donc `TITLE_ASCENT` 121 et `TITLE_DESCENT` 44, inchangés. Largeur des lettres (`w - g - d`) identique à C1 pour les 8 titres. `w`, `h`, `base`, `g` et `d` changent : valeurs dans `rendus/serie-b/fichiers.json` (`index_ts`).
- Face : couleur la plus sombre (5e centile) `#74DDF3`, contraste 12,6:1 sur `#090914` ; bord indigo sur le fond 1,9 à 2,1:1, face sur bord 6,0 à 7,9:1 (mesurés sur « Vue d'ensemble » et « Par jeu »).
- Rognage : aucune silhouette de lettre hors du recadrage, au moins 98 px entre les lettres et le bord du cadre de rendu ; voile d'ombre coupé au bord des images à 12 % d'alpha au plus.
- Durée : environ 10 minutes pour les 8 titres (583 s, processeur seul).

Limites : la face n'est pas un aplat parfait (bandes obliques d'un cyan plus clair, vers `#92EBFF`, à bords nets, placées différemment d'un titre à l'autre) ; la tranche indigo se détache peu du fond et tire sur le violet ; le « o » de « Rosters » peut toujours se lire « œ » ; l'ombre n'est pas identique au pixel à celle de C1. Non vérifié : vrai téléphone, écran à fort ratio de pixels, intégration dans l'application, fond clair.
