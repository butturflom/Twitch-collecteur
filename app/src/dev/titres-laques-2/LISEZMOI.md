# B3D-6 : titres de pages « C1+ » (prototype de style)

Prototype isolé et jetable : rien de l'application n'importe ce dossier, il n'est ni compilé ni embarqué dans `twitch-overlap.html`.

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
