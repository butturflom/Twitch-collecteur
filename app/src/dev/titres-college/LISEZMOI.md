# Titres de pages : Quantico Bold (série livrée) et prototype des polices universitaires

Décision de l'utilisateur du 04/12 : « une police sous licence libre au même style » que Varsity, finition laquée à face cyan et bord indigo gardée. Après la comparaison : **Quantico Bold sans contour, face cyan, bords indigo**, livrée dans le tableau de bord 2.0.33. Rien de l'application n'importe ce dossier (seules les images rendues sont recopiées dans `src/assets/titres/`). Aucune police n'est commitée. Varsity (droits non établis) ne sert qu'à la comparaison à plat.

## Rendre la série livrée (`q1-*.webp`)

Blender 5.3, Git Bash, depuis la racine du dépôt. La police (SIL OFL 1.1, Matthew Desmond, nom réservé « Quantico ») se télécharge hors dépôt :

```
S=<dossier hors dépôt>
mkdir -p "$S/polices-college/quantico" && cd "$S/polices-college/quantico"
curl -sSfLO https://raw.githubusercontent.com/google/fonts/main/ofl/quantico/Quantico-Bold.ttf
curl -sSfLO https://raw.githubusercontent.com/google/fonts/main/ofl/quantico/OFL.txt
sha256sum -c <<'FIN'
e3a88a18c85bfa8c08577abb07e3d490e9264fc09c3c690c6de382c8628901ff *Quantico-Bold.ttf
25995bcf8e8ddea1aafa5449870567cbbeae7e26b27ba30aca5642f2c02e9757 *OFL.txt
FIN
cd -
D=app/src/dev/titres-college
TC_POLICES="$S/polices-college" TC_VARIANTES=q1 TC_TITRES=tous TC_SORTIE=$D/rendus/q1 \
  "/c/Program Files/Blender Foundation/Blender 5.3/blender.exe" --background --factory-startup --python $D/rendre.py
```

Sortie : `rendus/q1/q1-<slug>-2x.webp` (à recopier tels quels dans `src/assets/titres/`) et `rendus/q1/q1.json` (généré, non versionné ; `w`, `h`, `base`, `g`, `d` à reporter dans « src/assets/titres/index.ts » (retiré en 2.1.0)). Contrôle du rejeu : comparer avec `sha256sum` les fichiers rendus et ceux du dépôt. Ne pas poser `TC_APERCU` ni `TC_VERNIS`. Un titre nouveau ou renommé s'ajoute à `TITRES` dans `rendre.py`.

**Série du 04/12** (Blender 5.3) : huit WebP, 133 364 octets. Rejeu identique (SHA-256 du WebP et du PNG) sur trois titres :

| Fichier | SHA-256 |
|---|---|
| q1-vue-densemble-2x.webp | `313b5ab200db6e1dc76f400e2cb2971d045ea851fc276d838646ea5f8779286a` |
| q1-par-chaine-2x.webp | `939a1a6a26033abf1939b130d7fb3f96e98ee06360e4f0a8a1a630136def5269` |
| q1-reglages-2x.webp | `d41d5960d4db0b3f7e84152c2b30b757e4cfed1b733830b972d97cff2b5c5323` |

**Approche des lettres** (variante `q1`, fonction `approche()`) : le prototype mettait le même blanc entre les boîtes des lettres, sans crénage. La série reprend les blancs visibles, en pixels à 2x : « Vu » 7,0 ; « d’ » et « ’e » 4,9 ; « le » 4,2 ; « Au » 1,4 ; « st » 3,9 ; « te » 3,0 ; « Pa » 13,7 ; « aî » 11,7 ; entre « Par » et « jeu » 5,9 ; « at » 15,1 ; « li » 4,2 ; « la » 4,6 (moins de 1 px ailleurs). Le crénage de la police (table GPOS) n'est pas repris : de nos paires, elle n'a que « AT ». La variante `quantico` est inchangée.

## Polices examinées

Téléchargées le 04/12 hors dépôt, une par dossier, avec leur fichier de licence OFL (SIL Open Font License 1.1). Source : `https://raw.githubusercontent.com/google/fonts/main/ofl/<dossier>/<fichier>`, sauf les trois fichiers statiques de Tourney, pris au dépôt de l'auteur, `https://raw.githubusercontent.com/Etcetera-Type-Co/Tourney/643f1026ad6d41b4527f42cd93c776414fdd6503/fonts/ttf/<fichier>` (licence à la racine de ce dépôt).

| Fichier | Octets | SHA-256 |
|---|---|---|
| graduate/Graduate-Regular.ttf (retenue ; nom réservé « Graduate ») | 59296 | `971222b309851d86f2513f89b510dc52d52ef7798b5f43af2c6f58d43df568e5` |
| graduate/OFL.txt | 4513 | `2643f19f015fe49e170727d070b7ee501d3f38e0810208a0567aff7b656a1875` |
| quantico/Quantico-Bold.ttf (retenue ; nom réservé « Quantico ») | 20896 | `e3a88a18c85bfa8c08577abb07e3d490e9264fc09c3c690c6de382c8628901ff` |
| quantico/OFL.txt | 4422 | `25995bcf8e8ddea1aafa5449870567cbbeae7e26b27ba30aca5642f2c02e9757` |
| tourney-statique/Tourney-Black.ttf (retenue) | 77412 | `ac2754d1fa1a0d1f6aa5263a0c87bf9d197b4f4a318c7147806e3aca7453e434` |
| tourney-statique/Tourney-Bold.ttf (essai de la fente d'origine) | 103648 | `ca4136b419fbdab956c91defa32a4819f954615fc6aa25e9f91735a828af2a1f` |
| tourney-statique/Tourney-ExtraBold.ttf (planche à plat) | 106204 | `c5d3ad34ee0e7c72fa0a9aeba53334394621ae541a43be9ddc6ec24677187d3e` |
| tourney-statique/OFL.txt | 4393 | `8e4050fb74972d5c2021517f5c9bb7d60af585a36e967fa61762225ed77abae1` |
| tourney/Tourney[wdth,wght].ttf (variable, premier tri) | 163380 | `ee686a1a657ca9397d4d1e9ba3ada1c10a5d9b6da53aeb94411cd62b1b793377` |
| tourney/OFL.txt | 4393 | `8e4050fb74972d5c2021517f5c9bb7d60af585a36e967fa61762225ed77abae1` |
| alumnisanscollegiateone/AlumniSansCollegiateOne-Regular.ttf | 163484 | `9bd48b280391794c7a5aea97476b25051b4705c7963e4b63b2c84876db31b59b` |
| alumnisanscollegiateone/OFL.txt | 4418 | `2b0ed87071361caf613d6362b46d7289037f1001af3b11ab747905692f87025e` |
| bigshouldersinline/BigShouldersInline[opsz,wght].ttf | 642132 | `417c1d07898a6648faa9e3a95d7302aa44ee614e2236a2b336e16922569d1fa3` |
| bigshouldersinline/OFL.txt | 4397 | `fbc746aabf0eb1847dfd92e2efc4596d79fa897d60b8e64062a22f585508fb3f` |
| chakrapetch/ChakraPetch-Bold.ttf | 78384 | `65fbf76d95651697275e19db4d717c0e95a789ddd3476478b05292104db278a0` |
| chakrapetch/OFL.txt | 4396 | `13831d02389d917d22fcfa6c79f98f8acbf61d230add0e73a4d4dc5f3bfb9e56` |
| bungeeinline/BungeeInline-Regular.ttf | 152376 | `5a07361627376971fa195e8500ec0fc5e0daf7df2f94ba8eb30d1b10ed7e0375` |
| bungeeinline/OFL.txt | 4473 | `d5787a50dde5be6c6daecab9ed459939b1bc37cff0d0e00257eaf1ec2cf4c16c` |
| iceland/Iceland-Regular.ttf | 47632 | `5b5919189e5d01a6fac79251aaf9fa9565a738c39974cbe13de98ac02ec7fff5` |
| iceland/OFL.txt | 4383 | `518962c41d4a5e96b0016bd8d8acc965413ea1a0102467e4955931e702b14a0d` |
| iceberg/Iceberg-Regular.ttf | 42808 | `dbbe0c4fceebe2e1c966362e9d647104c74796e52d494554eeabf4d6104fb2ff` |
| iceberg/OFL.txt | 4383 | `2d62278530348951887211d79d1dba04acebd6ed3b1c413f6154702efea3ea62` |
| russoone/RussoOne-Regular.ttf | 39124 | `bc0abcc660bd8b7ad3000ecb2898a27c58a29a50f7ec81652fa12e75148d09df` |
| russoone/OFL.txt | 4390 | `3ac1301549523d9861fedca12871f24e575fbd26d520632fc00ba849b471d275` |
| squadaone/SquadaOne-Regular.ttf (pas de « Î » capitale) | 19072 | `5b34a1633dbc48db3835d8a847bc475e6e0267121d3435854729ba4b407a05df` |
| squadaone/OFL.txt | 4420 | `d2f9c74aba2716333b0a3d283083f9fdc93b2e060c5ae094c79e97e8cba9d7e6` |

Les images sont des documents créés avec les polices : la clause de nom réservé vise les fichiers de police modifiés (lecture courante de l'OFL, non vérifiée par un juriste). Aucun fichier de police n'est modifié ni redistribué.

## Fichiers

| Fichier | Rôle |
|---|---|
| `inspecter.py` | é, î, É, Î, petites capitales, hauteurs (lecture directe des tables TrueType) |
| `mesurer_traits.py` | épaisseur des fûts ; Varsity : fût 0,202 de capitale, vide 0,049, liseré 0,051, petites capitales 0,80 |
| `plat.mjs` | planches à plat (tri de onze polices, planche finale de six) |
| `rendre.py` | géométrie (petites capitales, contour construit) et rendu ; l'aspect vient de `../titres-laques-2/serie_b.py` |
| `page.mjs` | page `comparaison.html` et `rendus/mesures.json` (généré, non versionné) |

## Rejouer (Git Bash, depuis la racine ; `S` = dossier hors dépôt qui contient `polices-college/` et `varsity-zip/`)

```
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
D=app/src/dev/titres-college
export TC_POLICES="$S/polices-college"
"$B" --background --factory-startup --python $D/rendre.py                       # toutes les variantes, trois titres, rendus/
TC_MESURE=1 "$B" --background --factory-startup --python $D/rendre.py           # tailles des huit titres
TC_VARIANTES=quantico-contour TC_TITRES=reglages TC_SORTIE=$D/rendus/rejeu "$B" --background --factory-startup --python $D/rendre.py
node $D/page.mjs "$S" --rejeu $D/rendus/rejeu
node $D/plat.mjs "$S" planche.html finale
```

## Procédé

- Échelle de la série B (199,255 px par unité à 2x) ; grande capitale de 111 px à 2x, comme les titres actuels.
- Grande initiale, petites capitales à 0,80. Aucune des trois retenues n'a de trait `smcp` : chaque petite capitale est réduite puis épaissie pour garder le fût de la grande. Pas de crénage : même blanc entre les boîtes des lettres.
- Épaississements par un octogone (coins coupés à 45 degrés, pas arrondis).
- Contour construit : cœur (la lettre), vide indigo, liseré cyan par lettre, fond indigo en retrait.
- Retouches nécessaires : accents é et î décollés ; liseré interrompu entre deux bords en vis-à-vis ; grains et jours minuscules des contre-poinçons supprimés ou bouchés ; S de Graduate et de Tourney rouvert (sans cela il se lit « 8 »).

## Mesures du 04/12

| Retenue (avec contour construit) | é, î natifs | « Vue d'ensemble » dans l'application | capitale à 278 px | huit titres, WebP 80 (extrapolés) | rejeu de « Réglages » (SHA-256 du WebP) |
|---|---|---|---|---|---|
| Quantico Bold (recommandée) | oui | 480 px CSS | 21,6 px | 171 511 octets (228 692 en base64) | identique, `ed9ec1beb5b275a0df8bdf6e927660ca9348cb255e656f567922c3f7531f7834` |
| Tourney Black | oui | 486 px CSS | 21,3 px | 158 465 octets (211 300) | identique, `3a91eb401fd256448370a6e53e7e529ed2caa224faa215abc599b26b4dd2665b` |
| Graduate | oui | 496 px CSS | 20,9 px | 188 080 octets (250 780) | identique, `c4b4254e729fd11f7760ff2b435eb2c237df87c0fc6888a870d35700c07998bc` |

Actuel (Leckerli One) : 412 px CSS, capitale de 25,1 px à 278 px, 190 476 octets pour les huit. Quantico sans contour : 393 px CSS, 26,4 px, 133 444 octets estimés. Plafond demandé : 303 Ko. Aucune silhouette rognée.

Extrapolation : trois titres rendus ; pour les cinq autres, octets par pixel d'image des rendus appliqués à leur taille prévue (géométrie mesurée, `TC_MESURE=1`).

Lecture (jugement visuel sur captures Chrome à un pixel par pixel CSS) : les trois se lisent à 278 px ; le « î » de Tourney et de Graduate avec contour devient une tache, celui de Quantico se lit. « Tourney Bold, fente d'origine » : la fente (0,02 de capitale) fait environ 1 px CSS dans l'application, la tranche domine ; écartée. Seul « Réglages » a été rendu pour cette variante.

Mesures ci-dessus : prototype, avant la série livrée. Limites relevées alors : à l'intégration, le coefficient `0.0813vw` de « bubble-title.tsx » (retiré en 2.1.0) serait à baisser (environ 0,070 pour Quantico avec contour), ainsi que `TITLE_ASCENT` et `TITLE_DESCENT` à remesurer. Pas de crénage. Les petits contre-poinçons (R, A) se réduisent à un point. Non vérifié : vrai téléphone, écran à fort ratio de pixels, cinq des huit titres, intégration dans une page, fond clair.

Planches (non versionnées, `rendus/planches/`) : `comparaison-application.png`, `comparaison-278px.png`, `comparaison-grand.png`, `comparaison-complete.png`, `planche-a-plat.png`.

## Couleurs inversées (04/12)

Choix de l'utilisateur après la première planche : « Je préfère le Quantico Bold sans contour, pourrais-tu inverser les couleurs ? » Variantes `quantico-inverse` (face `#3A22A8`, chanfrein et tranche `#75DFF5`) et `quantico-violet` (face `#7045FF`, mêmes bords). Seul réglage ajouté : vernis de face à 0,05 au lieu de 0,35 (à 0,35 la face sombre virait au gris violacé).

```
export TC_SORTIE=$D/rendus/inversion     # puis rendre.py avec TC_VARIANTES=quantico,quantico-inverse,quantico-violet, puis encore avec TC_MESURE=1
node $D/inversion.mjs                     # rendus/inversion/planche-inversion.html et mesures.json
```

Contrastes contre `#090914`, mesurés sur les PNG rendus (pixels intérieurs des lettres, trois titres ; médiane, et 5e centile entre parenthèses) :

| | face | bord (chanfrein et tranche) | face sur bord (médianes) | huit titres, WebP 80 extrapolés |
|---|---|---|---|---|
| face cyan | 14,8 (12,6) | 1,9 (1,5) | 7,8 | 133 444 octets (177 936 en base64) |
| inversion exacte | 2,16 (1,85) | 11,45 (8,3) | 5,3 | 134 234 (178 984) |
| face violet | 4,04 (3,74) | 11,45 (8,3) | 2,8 | 134 430 (179 248) |

La face cyan re-rendue est identique octet pour octet (SHA-256, trois titres) à celle de la première planche. Les deux variantes inversées n'ont pas été rejouées. L'ombre est plus faible avec des bords cyan (la tranche l'éclaire), d'où des images moins hautes ; la ligne de base reste dans les mesures. Planche : `rendus/planches/comparaison-inversion.png`.
