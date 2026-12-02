# B3D-3a : test de style d'un alphabet « Bubble » rendu dans Blender (prototype isolé et jetable)

Compare, sur un petit jeu de **14 glyphes** (`A u d i e n c s O v r l a p`, de quoi composer « Audiences » et « Overlap »), deux façons d'établir une typographie Bubble 3D réutilisable pour tous les titres, avant tout investissement dans un alphabet complet. **Rien de l'application ne dépend de ce dossier** : il n'est ni compilé ni embarqué dans `twitch-overlap.html`.

- **Piste S, « sur mesure par squelette »** : chaque lettre est dessinée comme des traits (`squelettes.json` : segments, courbes de Bézier, arcs, avances, crénage) ; chaque trait devient un tube (courbe à biseau rond, sphères aux bouts), les traits d'une lettre sont fusionnés par remaillage voxel, lissés et très légèrement gonflés en un seul volume sans jointure.
- **Piste I, « Inter Black gonflée »** : le contour d'Inter Black (TTF officiel, licence OFL) est maillé puis gonflé par l'équation de Poisson, comme `bubble-titre/bubble.py`, lettre par lettre.
- Même matière, même éclairage (les trois boîtes à lumière), même cadre et même pipeline d'image que B3D-1 : `bubble_alphabet.py` charge les fonctions de `../bubble-titre/bubble.py` **sans le modifier** (il coupe l'appel final `main()` ; une seule substitution, l'alignement du texte, vérifiée par `assert`).
- Chaque lettre est rendue **séparément, à sa place dans le mot** (le dégradé Nebula Dream couvre le mot entier, comme dans B3D-1), en 2x avec alpha, cadre serré, WebP qualité 80, alpha de l'ombre quantifié en 12 niveaux. La colorisation par le navigateur à partir d'un rendu neutre est volontairement hors de ce test.

## Rejouer

```bash
# 1. Police (non versionnée) : voir « Police » ci-dessous ; elle doit être dans police/Inter-Black.ttf
# 2. Rendu complet : piste S, piste I et titres entiers de B3D-1 (~10 min, 12 coeurs ; sort dans rendus/)
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python bubble_alphabet.py
node construire.mjs                       # écrit comparaison.html (un seul fichier, ouvrable en file://)
node construire.mjs --comparer <dossier>  # compare les empreintes SHA-256 de rendus/ avec celles d'un autre rejeu (rendus/stabilite.json)
```

Essais seulement (variables d'environnement) : `BUBBLE_MODE=apercu` (dessine les squelettes en 2D en quelques secondes, sans Cycles : on règle les proportions sans attendre un rendu), `S`, `I`, `T` (titres entiers de B3D-1), `BUBBLE_MOTS=Audiences`, `BUBBLE_SORTIE=<dossier>`, `BUBBLE_POLICE=<chemin>`. `rendus/`, `comparaison.html` et `police/` ne sont pas versionnés (`.gitignore` du dossier). Aucune installation : Blender, son Python, numpy et OpenImageIO suffisent.

## Police (piste I) : téléchargement, licence, empreinte

Jamais versionnée (`.gitignore` : `police/`, `*.ttf`, `*.otf`, `*.woff*`).

- Source officielle : dépôt `rsms/inter`, release v4.1, archive `https://github.com/rsms/inter/releases/download/v4.1/Inter-4.1.zip` (33 707 794 octets). Le dépôt ne contient pas de TTF statique « Black » (seulement du woff2 et le TTF variable de 879 708 octets, dont Blender ne peut pas fixer l'axe de graisse : aucune propriété de ce genre dans `TextCurve` ni `VectorFont`), d'où l'archive de la release, dont on n'extrait que `extras/ttf/Inter-Black.ttf` et `LICENSE.txt`.
- `Inter-Black.ttf` : 419 968 octets, SHA-256 `6342d3ea6dc088b43867f615e807d898adf100c93edb978b8e52c5eb71a264da` (le script avertit si l'empreinte diffère).
- Licence : SIL Open Font License 1.1 (`LICENSE.txt` de la release, copyright « The Inter Project Authors », SHA-256 `262481e844521b326f5ecd053e59b98c8b2da78c8ee1bdbb6e8174305e54935a`). Elle autorise l'usage, l'étude, la modification et la redistribution (y compris avec un logiciel), à condition de ne pas vendre la police seule, de garder la licence avec toute copie de la police, et de ne pas utiliser un « nom réservé » pour une version modifiée : le texte de cette copie ne déclare aucun nom réservé (pas de mention « Reserved Font Name » dans l'en-tête). Les images rendues à partir de contours de la police sont des documents créés avec elle : la licence ne s'y applique pas.
- À placer dans `police/Inter-Black.ttf`. Un téléchargement manuel de l'archive suffit (`unzip -j Inter-4.1.zip extras/ttf/Inter-Black.ttf -d police/`).

## Contenu du dossier

| Fichier | Rôle |
|---|---|
| `bubble_alphabet.py` | Script Blender (sans argument, graine fixe) : piste S, piste I, titres entiers de B3D-1 ; `BUBBLE_MODE=apercu` pour l'aperçu 2D des squelettes |
| `squelettes.json` | Données de la piste S : traits (lignes, Bézier, arcs), rayon du tube, avances, crénage, suivi |
| `construire.mjs` | Assemble `comparaison.html` ; `--comparer <dossier>` vérifie le rejeu par SHA-256 |
| `gabarit.html` | Gabarit de la page (composition des lettres en deux passes, section de la page choisie par `#b1` à `#b6`) |
| `jugements.json` | Verdicts de jugement visuel, avis et limites, écrits à la main après lecture des rendus |

## Ce que fait `bubble_alphabet.py`

- **Piste S** : chaque trait de `squelettes.json` est échantillonné (pas de 0,01 em), devient une courbe Blender à biseau rond (rayon 0,085 em), avec une sphère à chaque bout (terminaisons rondes) et pour les points du i. Toutes les pièces d'une lettre sont réunies, remaillées en voxels (0,005 em), lissées (Smooth, 14 passes) et très légèrement gonflées (Displace de 0,003 em) : un seul volume, sans couture. Les squelettes sont dessinés en em puis mis à l'échelle de B3D-1 (0,63 : la taille de texte 1,0 de Blender donne une hauteur d'x de 0,386 et une capitale de 0,515, comme Inter Black ; même relief et même ombre pour les deux pistes).
- **Piste I** : contour d'Inter Black en maillage plat, puis `maillage_plat` et `gonfler` de `bubble.py` (équation de Poisson), lettre par lettre. Les avances sont mesurées dans Blender (largeur d'encre de « cc » moins celle de « c »). Blender n'applique pas le crénage GPOS d'Inter : table à la main (`CRENAGE_I`, 3 paires) et suivi de 0,015.
- **Rendu d'une lettre** : cadre aligné sur la grille des pixels 2x (la lettre se repose au pixel près), éclairage de B3D-1 placé autour de la lettre, matière de B3D-1 avec dégradé selon l'abscisse du mot entier (Object coordinates + Map Range), puis réduction, cadre serré, WebP qualité 80, alpha de l'ombre en 12 niveaux. Le manifeste donne pour chaque rendu la position `gx`, `gy` (pixels 2x, origine = plume du mot, ligne de base) pour recomposer le mot.
- **Titres entiers de B3D-1** (mode `T`) : `bubble.py` chargé tel quel, avec `TITRES` remplacé (« Audiences », « Overlap »), sortie dans `rendus/titres-b3d1/`.

## Résultats mesurés (rejeu du 02/12, Blender 5.3, Chrome headless)

| Mesure | Piste S | Piste I |
|---|---|---|
| Poids WebP 2x, moyenne par glyphe (14 glyphes) | 2,6 Ko | 2,6 Ko |
| Total des 14 glyphes | 35,9 Ko | 37,0 Ko |
| Extrapolation à ~60 glyphes | 153,8 Ko | 158,4 Ko |
| Le plus lourd / le plus léger | O 3,9 Ko / l 1,3 Ko | O 3,7 Ko / l 1,3 Ko |
| Rendus coloriés par position (16 : « e » deux fois) | 41,0 Ko | 42,7 Ko |
| Durée des rendus (16 images, 12 coeurs) | 113 s | 110 s |

Par glyphe, WebP 2x en Ko, S puis I : A 3,3 / 3,3, u 2,6 / 2,5, d 3,0 / 3,1, i 1,7 / 1,9, e 2,6 / 2,9, n 2,5 / 2,5, c 2,7 / 2,8, s 2,7 / 2,8, O 3,9 / 3,7, v 2,5 / 2,8, r 1,8 / 1,8, l 1,3 / 1,3, a 2,6 / 2,7, p 2,8 / 2,9 (le détail, avec les PNG et les dimensions, est dans `comparaison.html`).

- **Rejeu** : deux rejeux complets (6 min chacun : titres B3D-1 129 s, pistes S et I 229 s) donnent **72 fichiers à l'empreinte SHA-256 identique** (`node construire.mjs --comparer <dossier du second rejeu>`).
- **Jointures** : posées côte à côte par empilement simple, les lettres montrent des rectangles faibles, parce que l'ombre douce d'une lettre voisine (alpha jusqu'à 0,5, 0,1 à 0,27 en moyenne sur les recouvrements, mesuré) voile le corps de la lettre déjà posée et s'arrête net au bord de son image. Une seconde passe CSS (`mix-blend-mode: lighten`, mêmes images) rend leur couleur aux corps et laisse les ombres : plus de rectangle. Piste S comme piste I.
- **Poids de la page** : environ 254 Ko.
- **Essai hors livrable** : rayon de tube 0,10 au lieu de 0,085 (lettres plus grasses, plus « bulle ») : le e et le s ne s'ouvrent presque plus ; il faudrait redessiner ces lettres plus larges.

## Verdicts, avis et coût d'un alphabet complet

Le tableau go/no-go complet et l'avis du prototypeur sont dans `comparaison.html` (section « Verdict mesuré ») et `jugements.json`. En bref : les deux pistes passent poids, rejeu, lisibilité à 278 px et qualité de volume ; **S est celle à poursuivre** (volume sans fossette, jonctions fondues, alphabet à soi), à condition de valider la graisse, plus légère qu'Inter Black ; **I** est le plan B (aucun dessin, mot lourd proche de B3D-1, mais fossettes aux angles rentrants et crénage à la main). Coût du dessin de S : 14 lettres en ~20 minutes (11 acceptées au premier dessin, 3 corrigées : A, v, e) ; alphabet complet (~55 glyphes restants, dont une vingtaine de formes difficiles, plus crénage et accents) : environ 1 à 1,5 journée de travail d'agent avec relecture. Un rendu colorié par position ne se réutilise pas : l'étape suivante doit rendre chaque glyphe en neutre et laisser le navigateur le colorier.

## Limites

- Chrome seulement ; la seconde passe en `lighten` n'a pas été essayée ailleurs.
- 14 glyphes seulement (ni accent, ni chiffre, ni ponctuation, ni capitale large) : l'extrapolation à 60 glyphes est une moyenne.
- Chaque lettre est rendue seule : pas de reflet ni d'ombre d'une lettre sur sa voisine ; l'éclairage est le même pour toutes les lettres (dans un titre entier, la lumière est fixe dans le mot).
- Le titre B3D-1 de comparaison est en Segoe UI Black (police système), pas en Inter.
- Le dessin de S est fait en une session et n'a pas été relu par un typographe ; avances et crénage réglés à l'oeil.
- Le rendu dépend de la version de Blender et de ses bibliothèques : l'identité à l'octet n'est garantie que sur la même installation.
