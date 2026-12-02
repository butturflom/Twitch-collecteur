# B3D-4 : titres « laqués réfléchissants » rendus dans Blender (prototype de style)

Prototype isolé et jetable : rien de l'application n'importe ce dossier, il n'est ni compilé ni embarqué dans `twitch-overlap.html`. Il sert à **comparer à l'écran trois variantes** d'un même effet, choisi par l'utilisateur le 02/12 après les refus du titre gonflé par équation de Poisson (`../bubble-titre/`) et des alphabets S et I (branche `b3d-3a`).

Demande de l'utilisateur : un effet réfléchissant sur la surface (volume, aspect graphique identifiable), un aspect moins gonflé, un dégradé qui reflète l'ambiance du site, et un vrai lettrage de caractère plutôt qu'une police de base. Familles retenues : « laqué sur lettrage expressif » (Star, Munki, Marleen) et « blocs graphiques » (White and Fat Typo, IMPOSSIBLE, ART). Dégradé : Orbit Purple, Nebula Purple, Dream Cyan (`DESIGN.md` §4). Pas de lueur, fond transparent.

## Les trois variantes

| Variante | Idée | Géométrie | Police retenue |
|---|---|---|---|
| V1 Laqué lettrage | Star, Munki, Marleen | face à biseau arrondi (laque) sur une plaque de flanc sombre décalée (somme de Minkowski du texte et d'un disque, 36 copies) ; vue quasi de face | MV Boli (provisoire, voir ci-dessous) |
| V2 Bloc graphique laqué | White and Fat Typo, ART | bloc extrudé franc, chanfrein à 45° (un segment), tranche plus sombre, vue de trois quarts à 24°, ombre franche (soleil étroit) | Inter Black |
| V3 Hybride | les deux | lettrage de V1 en bloc chanfreiné de V2, plaque de flanc sombre dessous, ombre franche | MV Boli (provisoire) |

Matière commune : `Principled BSDF`, peinture colorée en dégradé horizontal sur la largeur du mot, rugosité 0,05, spéculaire 0,9, vernis (coat) de poids 1 à rugosité 0 et IOR 1,6. Éclairage : `studio.exr` de Blender (CC0, Poly Haven / Greg Zaal, voir `datafiles/studiolights/world/license.txt`) en environnement invisible (fond transparent, il ne sert qu'aux reflets), trois boîtes à lumière rectangulaires hors de la caméra, et **deux cartes de reflet** : des plans émissifs qui n'existent que pour les rayons de reflet (nœud Light Path, Is Glossy Ray), placés dans la direction de réflexion des faces planes. En caméra orthographique toutes les faces planes reflètent la même direction : chaque carte dessine donc sur la laque une bande de reflet nette et oblique, comme le reflet d'une fenêtre sur un vernis. Les cartes ne s'éclairent pas en diffus, ne portent pas d'ombre et sont invisibles de la caméra : aucune lueur.

## Rejouer

```
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python app/src/dev/titres-laques/titres_laques.py
node app/src/dev/titres-laques/construire.mjs
```

Sans argument, tout est rendu (3 variantes x 2 titres), graine fixe, débruitage OpenImageDenoise. Sorties dans `rendus/` (`<variante>-<titre>-2x.webp|png`, qualités d'essai q60 et q70, `manifeste.json`), puis `comparaison.html` à côté de ce fichier. Comparer deux rejeux complets : copier `rendus/` ailleurs, rejouer, puis `node construire.mjs --comparer <ancien dossier>`. Variables d'essai : `TL_VARIANTES=v1,v3`, `TL_TITRES=par-chaine`, `TL_POLICE=<clé>` (clés dans `POLICES`), `TL_APERCU=1` (basse qualité, aperçu à plat sur le fond sombre), `TL_SORTIE=<dossier>`.

Fichiers versionnés : `titres_laques.py`, `construire.mjs`, `gabarit.html`, `jugements.json`, `.gitignore`, ce fichier. Ni police ni capture de référence.

## Pièges rencontrés (utiles pour la suite)

- **Pointes des polices script.** Le biseau et le décalage de courbe de Blender font de longues pointes aux cuspides des contours superposés (MV Boli, Segoe Script, Comic Sans, Ink Free) ; avec Comic Sans Bold la pointe faisait 36 em de haut et le rendu ne se terminait pas. Remèdes : la plaque de flanc est une somme de Minkowski (copies décalées sur un cercle) et non un décalage natif ; la face est convertie en maillage et tout sommet plus éloigné du texte plein que le rayon du biseau est ramené sur ce rayon (BVH du texte à plat).
- **Lumières et reflets.** Une boîte à lumière placée dans la direction de réflexion éclaire aussi la peinture en diffus et délave tout le titre, même à 25 W. D'où les cartes émissives limitées aux rayons de reflet.
- **Vue de trois quarts.** Combiner tangage et lacet d'une caméra orthographique incline la ligne de base du titre ; V2 et V3 n'utilisent que le lacet (24 et 22 degrés), la ligne de base reste horizontale.
- **Rendu long** : un titre en pleine qualité prend plusieurs minutes (processeur seul).

## Polices

Voir le tableau de `comparaison.html` (section 6) et `jugements.json` : polices essayées, retenues, licences, ce qui est su et non su. Aucune police n'est copiée dans le dépôt (`.gitignore`).

## Mesures de la passe du 02/12

- Rendu complet (3 variantes x 2 titres, 80 échantillons, image 2x) : environ 13 min 20 s sur ce PC (processeur seul) ; un titre de V1 prend 3 min, de V2 1 à 1,5 min, de V3 2 à 4 min.
- Poids WebP q80 (Ko de 1024 octets) : V1 45,5 et 31,1 ; V2 29,6 et 19,9 ; V3 39,9 et 28,1. Dix titres : V1 environ 383 Ko, V2 248 Ko, V3 340 Ko (moyennes), tous sous 600 Ko. Passer à q70 gagne environ 15 %, à q60 environ 20 % (tableau de `comparaison.html`).
- Rejeu : deux rejeux complets donnent 24 fichiers à l'empreinte SHA-256 identique (`rendus/stabilite.json`).
- Verdicts et avis : `jugements.json` et `comparaison.html`. Résumé : V1 passe les critères ; V2 et V3 ne montrent pas assez de reflets nets et ont des éclats en pointillé sur le chanfrein ; la limite commune est le lettrage (MV Boli), pas la lumière.
