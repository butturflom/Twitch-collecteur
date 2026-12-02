# B3D-5 : titres laqués avec de vraies polices expressives (prototype de style)

Prototype isolé et jetable : rien de l'application n'importe ce dossier, il n'est ni compilé ni embarqué dans `twitch-overlap.html`. Il prolonge `../titres-laques/` (B3D-4), dont la conclusion était que la matière laquée à « cartes de reflet » marche mais que **la police est le facteur limitant** (MV Boli ressemble à un autocollant, Inter Black est trop sage). Ici, trois vraies polices libres remplacent les polices du système, sur les mêmes deux titres (`Vue d'ensemble`, `Par chaîne`) : apostrophe, « î » et liaisons des scripts sont testés.

Contexte (décisions du 02/12) : Blender 5.3 est l'outil retenu ; les titres de pages sont des images rendues, une par titre, jamais dans la Carte. Refusés : le titre gonflé (B3D-1), les alphabets S et I (B3D-3a). Demandé : un effet réfléchissant sur la surface, pas de lettres de ballon, un dégradé violet vers cyan (Orbit Purple, Nebula Purple, Dream Cyan, `DESIGN.md` §4) et un lettrage de caractère.

## Les quatre variantes

| Variante | Police | Idée | Géométrie |
|---|---|---|---|
| A1 Leckerli One laqué | Leckerli One | script épais et rond (famille Munki) | face laquée bombée (dôme bas : biseau de 0,07 em, aplati à 60 % en Z) sur une plaque de flanc violet profond décalée de 0,085 em (somme de Minkowski du texte, 60 copies) ; vue de face (inclinaison 4 et 6 degrés) |
| A2 Pacifico laqué | Pacifico | script de pinceau à queues (famille Star) | même traitement, biseau de 0,035 em, plaque de 0,09 em, pointes filiformes coupées (voir « Pièges ») |
| B1 Bowlby One bloc | Bowlby One | bloc graphique (famille White and Fat Typo) | extrusion franche (0,12 em de demi-épaisseur), chanfrein arrondi à 6 segments, tranche violet profond, vue de trois quarts à 20 degrés (lacet seul), espacement des lettres 110 %, ombre franche |
| C1 Leckerli One en bloc | Leckerli One | le lettrage de A1 avec l'extrusion et le chanfrein de B1 | pas de plaque séparée ; extrusion de 0,1 em, chanfrein arrondi à 6 segments, vue à 22 degrés |

Matière commune : `Principled BSDF`, peinture en dégradé horizontal sur la largeur du mot, rugosité 0,05, spéculaire 0,9, vernis de poids 1 (rugosité 0, IOR 1,6). Éclairage : `studio.exr` de Blender (CC0, Poly Haven / Greg Zaal) en environnement invisible, trois boîtes à lumière hors caméra, et des **cartes de reflet** (plans émissifs visibles seulement des rayons de reflet, placés dans la direction de réflexion : bandes de reflet nettes, aucune lueur). Aucune lueur autour, fond transparent, ombre portée.

## Ce qui change par rapport à B3D-4

- **Chanfrein sans pointillé** : en B3D-4, la matière (face ou tranche) était choisie par la normale de chaque triangle, d'où une frontière en dents de scie le long des chanfreins (le « pointillé »). Ici, la face est tout ce qui est au-dessus du plan avant de la tranche (`z > ep`), la coupure suit un anneau de sommets régulier ; le chanfrein est un arrondi à 6 segments. Plus de pointillé à 2x.
- **Plaque de flanc visible** : la plaque éclairée à plat restait presque noire sur le fond sombre ; elle porte maintenant un peu d'émission (0,45) et des couleurs plus claires (`#3A22A8`, `#5B2FD0`, `#1B7EA8`).
- **Tranche contrastée** (B1, C1) : violet profond, vernis plus faible, au lieu d'une copie assombrie de la face.
- **Biseau plus étroit** (0,035 à 0,07 em au lieu de 0,055 à 0,095) et dôme aplati, pour sortir de l'effet « bonbon ».
- **Lumières plus faibles** : l'ancienne boîte à lumière principale lavait toute la face de pastel ; la face reste saturée, les reflets viennent des cartes (bandes obliques larges) et du biseau.

## Rejouer

```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python app/src/dev/titres-laques-2/titres_laques_2.py
node app/src/dev/titres-laques-2/construire.mjs
```

Sans argument, tout est rendu (4 variantes x 2 titres), graine fixe, débruitage OpenImageDenoise, 80 échantillons. Sorties dans `rendus/` (`<variante>-<titre>-2x.webp|png`, qualités d'essai q60 et q70, `manifeste.json`), puis `comparaison.html` à côté de ce fichier. Comparer deux rejeux complets : lancer la seconde fois avec `TL_SORTIE=<autre dossier>`, puis `node construire.mjs --comparer <autre dossier>`. Variables d'essai : `TL_VARIANTES=a1,b1`, `TL_TITRES=par-chaine`, `TL_APERCU=1` (24 échantillons, aperçu à plat sur le fond), `TL_LARGEUR=1152` (largeur de l'aperçu), `TL_SORTIE=<dossier>`.

Durée mesurée : voir « Mesures » plus bas. Fichiers versionnés : `titres_laques_2.py`, `construire.mjs`, `gabarit.html`, `jugements.json`, `.gitignore`, ce fichier. Ni police, ni rendu, ni page générée.

## Polices (téléchargées le 02/12 avec l'accord de l'utilisateur, aucune autre)

Source : dépôt GitHub officiel `google/fonts`, par `curl`. Chaque fichier est dans `police/` (ignoré par git) : à retélécharger pour rejouer. Le texte de licence `OFL.txt` de chaque police a été lu.

| Police | URL | Taille (octets) | SHA-256 |
|---|---|---|---|
| Leckerli One | https://raw.githubusercontent.com/google/fonts/main/ofl/leckerlione/LeckerliOne-Regular.ttf | 43 212 | `3F38ED99A07AB426EAA64C7D5773850A5DC8E6719B03125EFCE2CFBC82B083D7` |
| Pacifico | https://raw.githubusercontent.com/google/fonts/main/ofl/pacifico/Pacifico-Regular.ttf | 329 380 | `5B6C0D5334A7BF77DEA52B975C5A0C408878C0F7115ED5B6FB151F634B7BF701` |
| Bowlby One | https://raw.githubusercontent.com/google/fonts/main/ofl/bowlbyone/BowlbyOne-Regular.ttf | 59 856 | `C46A806D7B51FD4987E5F0BE449FE40A944CB407E43290CE1CDEED029A8CDC1D` |

Licences (`.../ofl/<dossier>/OFL.txt`, SHA-256 : Leckerli `2937C778...`, Pacifico `A47E5DAE...`, Bowlby `F3EE3EB2...`) : SIL Open Font License 1.1 pour les trois. Copyright : Gesine Todt (Leckerli One, nom réservé « Leckerli » et « Leckerli One »), The Pacifico Project Authors (Pacifico), Vernon Adams (Bowlby One, noms réservés « Bowlby », « Bowlby One » et « Bowlby One SC »). Ce que dit la licence : usage, copie, intégration, modification et redistribution permis gratuitement ; la police ne peut pas être vendue seule ; toute copie redistribuée garde le texte de licence ; une version modifiée ne peut pas porter le nom réservé ; et la clause finale précise que ces obligations **ne s'appliquent pas à un document créé avec la police**. Les titres sont des images de textes fixes, aucune police n'est redistribuée ni embarquée : pas de contrainte. Ce que je ne sais pas : si un juriste lirait « document » comme couvrant une image rendue en 3D (c'est la lecture courante pour du texte imprimé ou affiché en image, mais je ne l'ai pas vérifiée dans la FAQ de SIL ni auprès d'un juriste).

## Pièges rencontrés (utiles pour la suite)

- **Décalage négatif et petits trous** (A2, C1) : un décalage de contour trop fort ferme les petites contre-formes créées par les liaisons des scripts (entre « u » et « e », « n » et « s », etc.) ; le biseau auto-intersecte et laisse un point noir. Remède : croissance nette du contour (biseau plus décalage) de 0,02 em au plus pour Pacifico et Leckerli en bloc.
- **Pointe filiforme de Pacifico** : le décalage négatif retourne la terminaison fine du « P » en un filet long d'un demi-mot. Écraser les sommets (méthode B3D-4) laisse un filet ; la face de A2 supprime à la place les faces dont un sommet est trop loin du texte plein (`couper_pointes`). Un très court reste de la terminaison subsiste.
- **Pointes des polices script** (hérité de B3D-4) : Leckerli One en demande aussi la correction (`aplatir_pointes`).
- **Vue de trois quarts** : lacet seulement, la ligne de base reste horizontale.
- Rendu long : voir les durées.

## Mesures de la passe du 02/12

- Durée : un rendu complet (4 variantes x 2 titres, 80 échantillons, image 2x, processeur seul, 6 fils) a pris 43 min 16 s en lançant deux rejeux en parallèle sur ce PC (Ryzen 5 5500, 12 fils logiques). Par titre, selon la variante : A1 6 et 5 min, A2 11 et 9 min, B1 3 et 2 min, C1 4 et 3 min environ (à deux rejeux simultanés).
- Poids WebP q80 (Ko de 1024 octets), « Vue d'ensemble » puis « Par chaîne » : A1 43,0 et 30,8 ; A2 44,2 et 33,5 ; B1 23,8 et 17,0 ; C1 37,0 et 26,5. Dix titres : A1 369 Ko, A2 388 Ko, B1 204 Ko, C1 317 Ko (moyennes), tous sous 600 Ko. q70 gagne environ 15 %, q60 environ 22 % (tableau de `comparaison.html`).
- Rejeu : A1 et A2 viennent de deux rejeux complets de la commande sans argument ; B1 et C1 ont été relancés ensuite (espacement des lettres porté à 122 % et 110 %) puis rejoués une seconde fois, ces deux variantes seules (`TL_VARIANTES=b1,c1`, le manifeste est alors fusionné). Au final, 32 fichiers à l'empreinte SHA-256 identique (`rendus/stabilite.json`).
- Verdicts et avis : `jugements.json` et `comparaison.html`.
- Non vérifié : aucun passage sur un vrai téléphone ni sur un écran à fort ratio de pixels ; le rendu réduit à 278 px est une moyenne par blocs, pas celle d'un navigateur ; les polices n'ont pas été comparées glyphe par glyphe aux fichiers d'origine, seulement leur taille et leur SHA-256.
