# B3D-1 : titre « Bubble 3D » rendu dans Blender (prototype isolé et jetable)

Rend les titres de pages en lettres gonflées dans Blender 5.3, pour comparer à l'écran avec le titre SVG actuel (« bubble-title.tsx » (retiré en 2.1.0), lot 4a) avant de décider (B3D-2). **Rien de l'application ne dépend de ce dossier** : il n'est ni compilé ni embarqué dans `twitch-overlap.html`.

## Rejouer

```bash
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python bubble.py   # ~4 min, 12 coeurs ; sort dans rendus/
node construire.mjs                                                                                              # écrit comparaison.html (un seul fichier, ouvrable en file://)
node construire.mjs --comparer <dossier d'un autre rejeu>                                                        # compare les empreintes SHA-256 (critère « stabilité »)
```

`rendus/` et `comparaison.html` ne sont pas versionnés (`.gitignore` du dossier). Sans argument, graine fixe, rejouable à l'identique (vérifié : voir « Verdict »). Aucune installation : Blender, son Python, numpy et OpenImageIO (fournis avec Blender) suffisent.

## Ce que fait `bubble.py`

1. Le texte devient un maillage plat régulier (contour rééchantillonné, réseau hexagonal, triangulation de Delaunay contrainte).
2. Gonflement : équation de Poisson résolue sur le maillage (gradient conjugué, poids cotangente), puis `z = sqrt(2u + e²) - e` : dôme lisse, plus haut là où le trait est épais, pente finie au bord.
3. Matière : Principled BSDF, dégradé `#7045FF` → `#B65CFF` → `#F17BD7` de gauche à droite (coordonnées générées), vernis (coat) pour le reflet, léger sous-surface.
4. Éclairage : trois boîtes à lumière (clé en haut à gauche, appoint rose à droite, contre-jour), invisibles pour la caméra mais reflétées dans la bulle. Ombre douce portée reçue par un plan « shadow catcher » (n'apparaît que par son ombre). Fond transparent, aucune lueur.
5. Rendu Cycles CPU, 96 échantillons, débruitage OIDN, sur-échantillonnage 2 puis réduction en boîte (alpha prémultiplié), cadre serré.
6. Exports : PNG (écrit par le script, zlib 9), WebP via OpenImageIO à 4 qualités (60, 70, 80, 90 ; 80 retenue). L'alpha de l'ombre portée est quantifié en 12 niveaux : l'alpha est codé sans perte par WebP et pesait les deux tiers du fichier (45 Ko contre 30 Ko pour « Vue d'ensemble ») ; sur fond sombre la différence n'est pas visible.

## Police utilisée

**Segoe UI Black** (`C:\Windows\Fonts\seguibl.ttf`), repli de la voie (b). La voie (a) était impossible sans rien installer : ni Python 3.14 du système ni le Python embarqué de Blender n'ont les modules `fontTools` et `brotli` (vérifié), et Blender ne lit pas le woff2. Conséquence : **les lettres de B ne sont pas celles d'Inter 900** ; la comparaison de la chasse, du rythme et de la largeur avec le SVG est faussée. L'échelle de B est réglée sur la hauteur des lettres (égale à celle d'Inter à 64 px), pas sur la largeur. Aucun fichier de police n'est versionné. Pour la décision B3D-2, il faudra convertir Inter en TTF (instance `wght=900`) avec un outil que l'utilisateur accepte d'installer.

## Limites

- Le vrai titre serait un `h1` masqué + image `alt` : **non testé** dans ce prototype (la page de comparaison montre seulement les images).
- Chrome seulement (capture headless) ; ni Firefox, ni Safari, ni vrai écran Retina.
- Un titre = une image : tout changement de texte (traduction, nom de chaîne dans un titre) demande un nouveau rendu de 1 à 2 minutes et une nouvelle image embarquée.
- Défauts de maillage visibles seulement en grand : de petites fossettes aux angles rentrants (pied du « u », haut du « A »).
- Le rendu dépend de la version de Blender et de ses bibliothèques (OIDN, OIIO) : l'identité à l'octet n'est garantie que sur la même installation.

## Verdict (rejeu du 02/12, Blender 5.3, Chrome headless)

| Critère | Verdict | Mesure |
|---|---|---|
| Poids ≤ 40 Ko par titre à 2x (WebP) | GO | « Vue d'ensemble » 30,3 Ko (q80), « Audiences » 20,7 Ko, « Par chaîne » 20,1 Ko ; dix titres : 303 Ko au plus, ~237 Ko en moyenne (borne 400 Ko) |
| Netteté | GO | aucun escalier ni halo ; lisible à 278 px |
| Qualité visuelle | GO (jugement du prototypeur, à confirmer) | volume, reflets et ombre nettement meilleurs que le SVG ; police différente |
| `file://` | GO | page de 219 Ko, Chrome headless |
| Stabilité | GO | deux rejeux : 12 fichiers à l'empreinte SHA-256 identique |
| Contraste | GO (estimé) | ~3,7:1 pour #7045FF sur #090914 ; `h1` + `alt` non testés |

Poids de « Vue d'ensemble » à 2x : 1128 x 160 px. Durée d'un rejeu complet : environ 4 min 15 s (12 coeurs). Le détail est dans `comparaison.html` et `jugements.json` (verdicts de jugement visuel, versionnés avec ce dossier).
