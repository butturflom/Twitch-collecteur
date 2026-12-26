# Référence visuelle C — complément de l'OADS v1.0

22/12/2026. Décisions de l'utilisateur : **D22-9** (la version C), **D22-11** (Audiences et trois règles communes), **D22-12** (thème sombre), **D23-1** (Rosters), **D23-2** (Par chaîne), **D23-3** (Par jeu), **D24-1** (Chat), **D24-2** (Clip, Réglages, Trafic, Hall of Fame), **D24-3** (la Carte) (`SUIVI.md` §4). Ce fichier complète l'OADS sans réécrire les fichiers livrés (il n'est pas dans `MANIFESTE.json`). Il porte les valeurs et les règles visuelles de Playful Intelligence ; les statuts V, O, P, T sont définis dans [`DESIGN.md` §I.2](../../DESIGN.md).

## 1. Statut, source et limites

- **V sur le plan artistique** : la version C de la maquette « Vue d'ensemble » est la référence visuelle de **toute l'application**, en thème clair, sur ordinateur. Son **thème sombre** est validé depuis D22-12 (§3.14).
- **Source** : la page C telle qu'elle s'affiche, mesurée dans le navigateur à 1672 × 941. Témoin figé dans le dossier privé du projet, `repartir-de-zero/reference-c/` (page, captures, valeurs mesurées, sources, empreintes). SHA-256 de la page : `cedab61f93c62b41f0e49118a0769397ce680cd87f31742d3ada311ad0b4c180`. Si ce fichier et le témoin se contredisent, **le témoin gagne** et ce fichier est corrigé.
- **Archives** : les versions A (fond de VR-P117) et B (violet plus soutenu) restent dans le même témoin, pour comparaison seulement.
- **Dans l'application depuis le 25/12** : les neuf pages (2.7.0 à 2.15.0, D25-1 à D25-9), puis les images de partage et les rapports (2.18.0, D26-2), chacun validé à l'écran par l'utilisateur (réserve R3). Le 22/12, D22-9 n'autorisait encore ni code ni mise en production : chaque page a eu son propre accord. La page d'accueil n'est pas reprise.
- Portée : **[T]** vaut pour toute l'application, **[VE]** pour la Vue d'ensemble seulement (§4).
- Les valeurs sont relevées sur C. Une règle marquée **(P)** est déduite de C pour les autres pages : C ne la prouve pas à elle seule, l'utilisateur la confirme ou la corrige sur la première page déclinée. Trois l'ont été le 22/12 sur Audiences (D22-11), une le 23/12 sur Rosters (D23-1, thème sombre) ; elles ne portent plus le (P).

## 2. L'esprit, en six règles [T]

1. **Le violet vif se mérite** : il est réservé à l'action principale, à la sélection, aux données et au repère « En direct ». Le fond et le menu sont violets, mais plus doux.
2. **Les surfaces sont claires et opaques** ; la vivacité vient des objets, des chiffres et des boutons, pas du fond.
3. **Trois niveaux de relief, pas plus** (§3.4) : tout ne flotte pas.
4. **Au plus un moment illustré par page, ou par onglet quand la page en a** (V, D22-11) ; une vue de lecture peut n'en avoir aucun. Les **tableaux denses restent sobres** (VR-P119 ; V, D22-11) : aucun décor, en-tête toujours visible, et la petite planète n'y sert qu'à reconnaître la chaîne.
5. **Le chiffre d'abord** : grand, noir violacé, avec sa source, sa période et son unité à côté.
6. **L'illustration ne dit jamais un chiffre** : retirer tous les objets 3D ne fait perdre aucune information.

## 3. Règles et valeurs communes [T]

### 3.1 Échelle et grille (OUI-10)

L'unité est le `rem` : `clamp(14px, min(.957vw, 1.84vh), 19px)`, soit 14 px à 1440 × 900, 16 px à 1672 × 941, 18,4 px à 1920 × 1080. Tout grandit ensemble. Les pixels ci-dessous sont donnés à 16 px.

| Élément | Valeur |
|---|---|
| Structure | menu fixe à gauche 16,4 rem (262 px), contenu fluide, largeur maximale 112 rem |
| Marges du contenu | .75 rem en haut, 1,25 rem sur les côtés, 2,5 rem en bas |
| Écart entre cartes | .75 rem ; entre indicateurs .65 rem ; entre groupes d'indicateurs .7 rem |
| Marge intérieure d'une carte | .8 rem × 1,15 rem ; indicateur .55 / 1,05 / .85 / 1,1 rem |
| Écart titre → contenu | .35 rem ; entre commandes .6 rem |
| Lignes de liste | 3,25 rem de haut, séparées par un trait de 1 px |

Fenêtre étroite : menu réduit à une colonne d'icônes **avec leur libellé** (6,4 rem) dès 1270 px ; blocs empilés sous 1040 px ; une colonne sous 860 px. Aucun défilement horizontal de 700 à 2560 px.

### 3.2 Couleurs et usages (FND-02, FND-03)

| Rôle | Valeur | Usage |
|---|---|---|
| Fond des pages | dégradé 168° `#B197F3` → `#A585EE` (45 %) → `#9B78EA`, fixe | toutes les pages analytiques |
| Menu | dégradé 180° `#D1BFF8` → `#BFA7F3` | toujours plus clair que le fond |
| Carte | dégradé 176° `#FDFBFF` → `#F6F0FF` | surface standard, opaque |
| Indicateur | dégradé 176° `#FFFFFF` (30 %) → `#F8F2FF` | chiffres clés |
| Tuile dans une carte | `#FFFFFF`, liseré `#E6DAFB` | jamais une seconde carte en relief |
| Plateau de regroupement | blanc à 22 % sur le fond | regrouper des indicateurs de même source |
| Texte principal | `#0F0545` ; grands chiffres `#0B0238` | sur carte, menu et fond |
| Texte secondaire | `#46376F` | sur carte seulement |
| Texte posé sur le fond ou le menu | `#1E0C55` | sous-titres, titres de groupe |
| **Action principale** | dégradé `#9546F8` → `#8730F4` (48 %) → `#7520E6`, texte blanc | un bouton principal par zone (P) |
| **Sélection** | dégradé `#9040F6` → `#7D2BEE`, texte blanc | onglet, période, mesure choisis |
| Lien, info | `#5A1EC4` | texte et icône d'aide |
| Icône de titre | `#7A22EE` | bicolore, sans conteneur |
| Pastille neutre | fond `#E2D6F8`, texte `#4A1A9E` | précision courte (« au total ») |
| Hausse | fond `#C9F5D5`, texte `#0A5A2B` | avec une flèche et un signe, jamais la couleur seule |
| Source Twitch / source chat | `#2F55C4` / `#0D6B55` | pastille devant le nom de la source, écrit en toutes lettres |
| En ligne / en direct | `#1FAE62` / `#FF4F7E` | point à côté du mot |
| Jaune | `#FFDF5D` → `#FFC414` → `#F5A800` | part d'un total, accents d'objets ; **valeur toujours écrite à côté** (contraste du jaune trop faible seul) |
| Traits / piste vide | `#E3D7FA` / `#E2D6F8` | séparateurs, fond de barre |
| Valeur absente | `#5F4E96` | tiret long et explication |
| Focus | contour 3 px `#2B0A8F`, décalé de 3 px | partout, visible au clavier |

Contrastes mesurés sur la page : 4,97:1 au plus bas pour un texte ; blanc sur l'action, 4,66 à 6,76:1 ; texte secondaire sur carte, 9,2:1. La couleur propre d'une chaîne ne devient jamais une couleur d'état ou d'action.

### 3.3 Typographie (FND-04)

Titres et chiffres en **Bricolage Grotesque** ; texte et interface en **Manrope**. Chiffres tabulaires. Phrases normales, pas de capitales forcées.

| Rôle | Police, graisse | Taille | Interligne, approche |
|---|---|---|---|
| Titre de page | Bricolage 800 | 2,65 rem (42 px) | 1 ; −.028em |
| Titre de section | Bricolage 800 | 1,75 rem (28 px) | 1,1 ; −.03em |
| Titre de carte | Bricolage 800 | 1,32 rem (21 px) | 1,1 ; −.02em |
| Titre d'indicateur | Bricolage 750 | 1,13 rem (18 px) | 1,12 ; −.012em |
| Grand chiffre | Bricolage 800 | 3,12 rem (50 px) | 1 ; −.03em |
| Chiffre de liste / de tuile | Bricolage 800 | 1,08 / 1,8 rem | 1 |
| Sous-titre de page | Manrope 650 | 1,02 rem (16 px) | 1,4 |
| Menu | Manrope 700 | .97 rem (15,5 px) | — |
| Bouton / sélecteur | Manrope 800 / 700 | .92 / .9 rem | — |
| Corps | Manrope 500 à 700 | .875 rem (14 px) | 1,4 |
| Aide, axe, légende | Manrope 600 | .75 à .82 rem (12 à 13 px) | 1 à 1,25 |

### 3.4 Arrondis et relief (OUI-01, OUI-03)

| Élément | Rayon |
|---|---|
| Plateau | 1,95 rem (31 px) |
| Fenêtre | 1,8 rem |
| Carte, indicateur | 1,6 rem (26 px) |
| Sélecteur / son choix actif | 1,5 / 1,2 rem |
| Bouton | 1,35 rem (forme de pilule) |
| Tuile | 1,25 rem (20 px) |
| Entrée de menu, pastille, barre | 1 rem |

Un élément contenu a toujours un rayon plus petit que son contenant.

| Niveau | Pour quoi | Ombre |
|---|---|---|
| **1, fort** | indicateurs, action principale, page active du menu | indicateur : `inset 0 .12rem 0 #fff, inset 0 -.17rem 0 #cdb6fa, 0 .18rem .3rem rgba(60,14,165,.2), 0 1.05rem 1.5rem -.6rem rgba(50,6,150,.58)` ; action : `inset 0 .12rem .1rem rgba(255,255,255,.42), inset 0 -.18rem .2rem rgba(66,8,170,.48), 0 .5rem .85rem -.3rem rgba(60,8,170,.7)` |
| **2, moyen** | cartes | `inset 0 .08rem 0 #fff, inset 0 0 0 1px rgba(255,255,255,.75), 0 .06rem .12rem rgba(60,14,165,.2), 0 .5rem .9rem -.55rem rgba(60,14,165,.46)` |
| **3, léger** | boutons secondaires, sélecteurs ; tuiles : liseré seul | `inset 0 .07rem 0 #fff, inset 0 0 0 1px rgba(255,255,255,.7), 0 .06rem .16rem rgba(60,14,165,.2)` |

Ombres toujours violettes, jamais grises ni noires. Pas de lueur, pas de verre flouté derrière des données.

### 3.5 Navigation (OUI-04)

- Menu à gauche : logo, pages groupées (Observatoire, Audiences, Détail, Configuration), actions en bas. Mêmes pages et mêmes noms que l'application en service.
- Entrée : 2,5 rem de haut, icône 1,5 rem et libellé, écart .85 rem. Page active : 2,9 rem, fond d'action, texte blanc, `aria-current`. Survol : blanc à 42 %.
- Titre de groupe : Manrope 700, .78 rem, `#1E0C55`.
- Haut de page : titre à gauche ; période, état du collecteur et écoute à droite, sur une ligne. Sections internes en sélecteur sous le titre, avec la plage exacte écrite à côté.
- Le menu et le haut de page sont **sur le fond**, jamais dans une barre sombre.

### 3.6 Commandes et états (OUI-02, OUI-05)

| État | Rendu |
|---|---|
| Principal | fond d'action, texte blanc, relief 1 ; 2,5 rem de haut (40 px) |
| Secondaire | fond de carte, texte `#0F0545`, relief 3, même hauteur |
| Sélecteur | rail clair, choix de 2,02 rem dans l'en-tête et 1,75 rem dans une carte |
| Lien | `#5A1EC4`, flèche, souligné au survol |
| Survol | luminosité +5 % ; choix non actif : fond `#E2D6F8` |
| Appui | descend de .14 rem |
| Choisi | fond de sélection, texte blanc, `aria-pressed` ou `aria-selected` |
| Focus clavier | contour 3 px (§3.2) |
| Désactivé | texte `#75699B`, curseur interdit, pas de survol ; la raison reste lisible à côté ou en infobulle |

Transitions de .12 à .25 s, coupées par `prefers-reduced-motion`. Un bouton rond sans texte a un nom accessible. L'arrêt d'une action reste à côté de son démarrage.

### 3.7 Cartes (OUI-03)

- Une carte porte un titre, une icône bicolore et, si besoin, une aide ou un lien à droite.
- Indicateur : objet 3D à gauche, titre et portée à droite, grand chiffre, puis une petite visualisation ou une barre. Hauteurs égales sur une rangée.
- Taille d'une carte = importance éditoriale, jamais la valeur.
- Fenêtre : fond de carte, rayon 1,8 rem, voile `rgba(26,8,80,.5)`, fermeture en haut à droite et par Échap.

### 3.8 Graphiques et tableaux (OUI-06, ODVS-01)

- **Courbe** : trait plein arrondi en trois tons (`#5A14CF` ombre, `#8B37F5` corps, `#C493FF` reflet), aire `#8B37F5` de 50 % à 5 %, points blancs cerclés `#7A27EA`. Bulle de valeur : fond d'action, Bricolage 800.
- **Barres** : dégradé `#B478FF` → `#7C2BEC`, sommet arrondi, origine à zéro.
- **Jour en cours** : hachures `#DCC6FF` / `#9A55FA`, segment pointillé, cercle `#A862FF` et mention « en cours ».
- **Anneau** : C en montre trois parts, `#8B37F5` → `#B06BFF`, `#FFB800` → `#FFD84D`, `#F0407F` → `#FF85B1`, chacune avec son nom et sa valeur dans la liste voisine. Seulement si les parts s'additionnent : jamais pour des audiences qui se recoupent.
- **Axes** : traits horizontaux `#E3D7FA`, libellés `#46376F`, zéro visible, dernière date en gras.
- **Tableau** : même carte, bouton graphique ou tableau à côté, chiffres alignés à droite, un trait entre les lignes, ni zébrure, ni objet, ni couleur de fond. Le signe ≈ précède une estimation.
- Toute valeur du graphique est atteignable au clavier et dans le tableau.

### 3.9 Données absentes (OUI-09)

Inconnu n'est jamais zéro. Jour sans donnée : zone hachurée et **mots** (« pas de données », « pic non connu »). Valeur absente : tiret long `#5F4E96`, barre hachurée et raison (« détail gardé quelques jours seulement »). La plage réellement couverte reste écrite dans l'indicateur.

### 3.10 Logo (FND-05)

Lettres blanches épaisses et inclinées, socle violet, planète violette derrière, anneau doré qui passe derrière le mot puis devant le pied du O et du P, deux étoiles. 15 rem de large dans le menu, 6 rem (84 px) dans le menu réduit, où il reste lisible. Direction **V** ; dessin final **à finaliser** (§5). Jamais recoloré, jamais posé dans un cadre.

### 3.11 Bean (FND-09)

- Un seul gabarit : gélule un peu plus large en bas, bras décollés, deux jambes nettes, **sans visage ni accessoire**. Une seule matière. Seule la couleur change.
- Couleurs relevées : jaune `#FFD02B` → `#FFAE00`, violet `#A052FF` → `#7626F0`, rose `#FF5C9C` → `#EE2F7C`, lavande `#D2A8FF` → `#A05AF8`.
- Il illustre un groupe ou une ambiance. Il ne représente jamais un viewer, un nombre ni un comportement observé.

### 3.12 Matières 3D et lumière (FND-07, FND-08)

| Matière (famille OADS) | Réglage relevé | Objets |
|---|---|---|
| Argile (Soft Clay) | rugosité .92, sans vernis, grain fin | planètes, rochers, nuages, cadeau, micro |
| Plastique doux (Soft Plastic) | rugosité .36, vernis .42 | télé, planète du logo, pointe de la fusée ; Bean (vernis .34) |
| Céramique (Ceramic) | rugosité .20, vernis 1 | anneaux, étoiles, corps de la fusée, écran ; lettres du logo (rugosité .30, vernis .60) |
| Verre doux (Soft Glass) | rugosité .08 à .14, bord lumineux | bulle de message, hublot, cristaux |

- Une matière par rôle : deux objets voisins de matière différente doivent se distinguer au premier coup d'œil.
- **Une seule lumière** pour tous les objets : principale en haut à gauche, appoint rosé à droite, contre-jour violet. Vue de face, sans perspective, ombre portée violette et courte.
- Planètes : quasi-sphères, cratères légers, couleur propre de la chaîne ; anneau décoratif sans valeur.
- Or commun aux anneaux, étoiles et antennes : `#FFD128` environ.
- Taille : objet d'indicateur 5,4 rem, tuile 3,95 rem, liste 4 rem. Image fixe, fond transparent, texte alternatif vide quand elle est décorative.

### 3.13 Icônes (FND-06)

Trait et aplat violets, sans conteneur, 1,85 rem devant un titre et 1,5 rem dans le menu. Les objets 3D sont des illustrations, jamais des boutons.

### 3.14 Thème sombre (D22-12, D23-1)

**V sur le plan artistique le 22/12**, sur la Vue d'ensemble et Audiences, sur ordinateur. Maquette dans le dossier privé du projet, `repartir-de-zero/maquette-4-sombre/` (page, captures, sources, rendus) ; SHA-256 de la page : `c7bbcbcffcbcb501e7d61063e3fc60931b3d257286e807bad343b7035444e14c`. Son emploi sur les autres pages, d'abord une règle (P), est confirmé depuis la validation de Rosters dans les deux thèmes (D23-1).

- **Seules changent les couleurs, les ombres et la lumière** : mêmes formes, tailles, emplacements, textes et fonctions qu'en clair. Les §3.1, 3.3, 3.5 à 3.7 et 3.9 à 3.13 valent tels quels, sauf leurs couleurs.
- **Violet de nuit**, pas le bleu-noir de Deep Space, qui reste ce qui est en service.
- **Le relief** ne vient plus de l'ombre, invisible sur du sombre, mais d'un reflet en haut et d'un liseré violet clair. Toujours trois niveaux.
- **Le violet vif garde les boutons du clair et y gagne une lueur** : seule exception à « pas de lueur » (§3.4), réservée à l'action et à la sélection. Dans les graphiques, il monte d'un ton.
- **Grille à dégradé** : le sens s'inverse. En clair, la case forte est la plus foncée ; en sombre, la plus vive. La légende suit.
- **Objets 3D** : rendus à nouveau avec une lumière de nuit (contre-jour violet), jamais éclaircis à la main. **Logo** : celui de C, inchangé.

| Rôle | Valeur en sombre |
|---|---|
| Fond des pages | dégradé 168° `#22136A` → `#1A0F52` (45 %) → `#140A40`, fixe, avec deux lueurs violettes très douces (en haut à droite, en bas à gauche) |
| Menu | dégradé 180° `#321F86` → `#21145F` ; survol violet clair à 20 % |
| Carte / indicateur | `#33227F` → `#291B69` / `#412A9C` → `#2F1F78` |
| Bouton secondaire, sélecteur sur le fond, tuile | `#3E2A95` → `#33227F` (tuile `#3F2B97`) ; rail de sélecteur dans une carte `#23165E` |
| Plateau de regroupement | `rgba(150,110,255,.13)` |
| Liseré / reflet haut / ombre | `rgba(178,142,255,.26)` / `rgba(214,190,255,.24)` / `rgba(5,0,34,.72)` |
| Texte principal / secondaire / sur le fond | `#F8F4FF` / `#CBBDF4` / `#DDD2FB` ; grands chiffres `#FFFFFF` |
| Action principale | dégradé du clair, lueur `rgba(150,70,255,.85)` ; sélection `#9A4BFA` → `#7F2DF0` |
| Lien, info / focus | `#D2B2FF` / contour blanc de 3 px |
| Trait / piste vide / valeur absente | `#46359A` / `#4B389F` / `#B9ABE8` |
| Graphiques | courbe `#A65CFF`, reflet `#E2C6FF`, barres `#CB9CFF` → `#8D3BF6` ; jour en cours hachuré `#B678FF` / `#5A43B6` |
| Source Twitch / source chat | `#5D8BFF` / `#27C596` |
| Hausse / baisse | pastille `#125B42`, texte `#9DF5C0` ; soldes `#86EFB0` / `#FF9FC4` |
| Pastille neutre | fond `#553FB0`, texte `#F3EBFF` |
| En-tête de tableau | fond `#4A35A4`, texte `#EFE6FF` |
| Grille à dégradé | `#32227C` → `#8A3CF0` |
| Étiquette posée sur une scène | fond `#1F1259`, texte blanc |
| Voile derrière une fenêtre | `rgba(8,2,38,.72)` |

Mesuré sur la maquette : contraste des textes d'au moins 4,5:1, aucun texte sous 12 px, aucune zone cliquable sous 36 px. Le choix du thème (sombre au départ, D25-10) et son sélecteur ne sont pas dessinés.

## 4. Propre à la Vue d'ensemble [VE]

À ne pas recopier d'office sur une autre page :
- les deux plateaux « Sur Twitch » (un indicateur) et « Dans le chat » (trois), en 1 / 3,06, et le choix de ces quatre chiffres ; la **séparation des sources**, elle, vaut partout ;
- les quatre objets : télé, trio de Bean, bulle, deux anneaux liés ;
- la scène « En direct » (planète, Bean, cristaux, nuages) et son dégradé ;
- la rangée « Jour par jour » / « En direct » (1,32 / 1) et la rangée « Jeux », « Streamers montants », « Repères » (1,1 / 1,12 / 1) ;
- les hauteurs fixes : indicateurs 12,35 rem, deuxième rangée 15,9 rem, troisième 14,3 rem ;
- les onglets Radar, Trafic, Hall of Fame et la suite « En direct et chaînes ».

Chaque autre page garde son contenu et ses fonctions, choisit sa composition avec les règles du §3 et, au plus, un moment illustré à elle.

### 4 bis. Propre à Audiences (D22-11)

Maquette validée sur le plan artistique le 22/12, en clair, sur ordinateur : dossier privé du projet, `repartir-de-zero/maquette-3-audiences/` (page, captures, sources, écarts avec la page en service). SHA-256 de la page : `c578d2bf1de4cea0f3d2ac3198e0faee1926f50da6bcceca75f4ee3d8a0a6cfe`.
- Onglets et plage sous le titre, comme sur la Vue d'ensemble ; indicateurs communs aux trois onglets, en deux plateaux (« Dans le chat », « Raids reçus »).
- **Migrations** : la carte est le moment illustré, en pleine largeur, la liste des trajets dessous (demande de la 2.2.1). Flèche en tube, à la couleur de la chaîne de départ (depuis la 2.23.0, à la demande de l’utilisateur : trait fin, plus net vers l’arrivée, petite pointe, nombre sans contour coloré) ; de petits Bean remplacent les points animés et disparaissent en mouvements réduits.
- **En commun** : aucun moment illustré ; grille en dégradé violet, texte foncé dans toutes les cases.
- **Raids et parcours** : scène du dernier raid, les quatre précédents à côté ; quatre raids et quatre parcours visibles, le reste à déplier.

### 4 ter. Propre à Rosters (D23-1)

Maquette validée sur le plan artistique le 23/12, en clair et en sombre, sur ordinateur : dossier privé du projet, `repartir-de-zero/maquette-5-rosters/` (page, captures, sources, écarts avec la page en service). SHA-256 de la page : `c417bd9f470186e488da676655e6db427670615e3022bf82d483a6b8772991f1`.
- **Mes rosters** : la liste des rosters à gauche, le roster choisi à droite avec son Net Reach en grand, au lieu de cartes côte à côte. Cette scène est le moment illustré de l'onglet.
- « Chaîne par chaîne » et « Chevauchement sur la durée » restent ouverts sous le roster choisi.
- **Comparateur** : de deux à quatre chaînes en grandes planètes au-dessus d'un tableau sobre ; les planètes sont le moment illustré de cet onglet.
- Les textes de méthode passent dans les fenêtres d'information ; ce qui change la lecture d'un chiffre reste visible (estimation, chiffre fragile, chat partagé, chaîne plus suivie, paires écartées).
- Dessinés ici pour la première fois d'après C : les champs de saisie, l'action destructive avec confirmation et l'état sans aucun roster.

### 4 quater. Propre à Par chaîne (D23-2)

Maquette validée sur le plan artistique le 23/12, en clair et en sombre, sur ordinateur : dossier privé du projet, `repartir-de-zero/maquette-6-par-chaine/` (page, captures, sources, écarts avec la page en service). SHA-256 de la page : `ffbb3806cd96ea61116b0eceaff60704ebf926355837f884725b8294ec681042`.
- **Un seul moment illustré pour toute la page**, au-dessus des onglets : la planète de la chaîne choisie et une antenne (en direct), ou l'antenne au repos sous la lune (hors ligne). Les trois onglets restent sobres.
- Les indicateurs secondaires, repliés dans la page en service, sont toujours visibles à côté de la chaîne.
- **Lives et raids** : les lives précédents sont un tableau ouvert, cinq lignes puis le reste à déplier.
- Les textes de méthode passent dans les fenêtres d'information ; ce qui change la lecture d'un chiffre reste visible (journées agrégées, estimation, raids non relevés, pic qui comprend les viewers du raid).

### 4 quinquies. Propre à Par jeu (D23-3)

Maquette validée sur le plan artistique le 23/12, en clair et en sombre, sur ordinateur : dossier privé du projet, `repartir-de-zero/maquette-7-par-jeu/` (page, captures, sources, écarts avec la page en service). SHA-256 de la page : `b0433aa69f46cabec982cc1f0d51d7081396b1c07e8baae10acdb013a795fd42`.
- **Un seul moment illustré pour toute la page**, au-dessus des onglets : le podium des trois premiers jeux, qui contient l'indicateur « N° 1 en audience ». Les trois onglets restent sobres.
- **Hausse et baisse** (onglet Changements) : barres de part et d'autre d'un axe, hausse en vert à droite, baisse en rose à gauche, même échelle dans les deux colonnes, chiffre toujours écrit.
- **Chevauchement** : la case survolée, ou atteinte avec les flèches, est lue en toutes lettres sous le tableau.
- Les textes de méthode passent dans les fenêtres d'information ; la note de fiabilité des effets médians reste visible.

### 4 sexies. Propre à Chat (D24-1)

Maquette validée sur le plan artistique le 24/12, en clair et en sombre, sur ordinateur : dossier privé du projet, `repartir-de-zero/maquette-8-chat/` (page, captures, sources, écarts avec la page en service). SHA-256 de la page : `dc79150664aac0d431b71da157aa97515d58f720fb8665f37c280dfc066b0502`.
- **Un seul moment illustré pour toute la page**, partagé par les trois onglets : trois personnages qui discutent, avec la planète de la chaîne derrière eux quand une seule chaîne est choisie. « Messages analysés » est dans ce bloc.
- **Une couleur par famille, la même partout** : réactions et rire en ambre, hype en rose, commentaires et négatif en bleu canard, interactions et questions en violet. La couleur n'est jamais seule : nom au bout du trait, chiffre en légende, lecture en tableau.
- **Cases teintées** des tableaux : plus la case est soutenue, plus le chiffre pèse dans sa colonne ; le chiffre reste écrit.
- La description des sept types de messages passe dans la fenêtre d'information.

### 4 septies. Propre à Clip, Réglages, Trafic et Hall of Fame (D24-2)

Maquette validée sur le plan artistique le 24/12, en clair et en sombre, sur ordinateur : dossier privé du projet, `repartir-de-zero/maquette-9-dernieres-pages/` (page, captures, sources, écarts avec les pages en service). SHA-256 de la page : `3244c0402353e43178c9c4c60f67be29685fff4c53e23898507a7924b38c7143`. Trafic et Hall of Fame sont des onglets de la Vue d'ensemble.
- **Clip** : une scène de tournage en tête, avec la planète de la chaîne quand une seule est choisie. Les trois plus forts moments sont des cartes sur une bande de pellicule, avec le moment et l'habitude en deux barres ; à partir du rang 4, un tableau.
- **Réglages** : une scène par section (pupitre, prises, coffre). La liste des chaînes prend toute la largeur, en colonnes. Les prises montrent l'état réel de la liaison, toujours écrit aussi en mots.
- **Trafic** : les huit chaînes restent dans les graphiques, quatre au plus en couleur par défaut et les autres en gris violet ; un clic sur un nom change ce choix. Nom et planète au bout du trait, lecture en tableau.
- **Hall of Fame** : la première du classement est mise en scène avec sa planète et un trophée ; le classement complet reste un tableau sans décor.
- **Bloc « En direct »** : un bandeau dans Trafic et Hall of Fame ; le Radar de la Vue d'ensemble ne change pas.

### 4 octies. Propre à la Carte (D24-3)

Maquette validée sur le plan artistique le 24/12, en clair et en sombre, sur ordinateur : dossier privé du projet, `repartir-de-zero/maquette-10-carte/` (page, captures, sources, écarts avec la page en service). SHA-256 de la page : `01414734b45d2cf239880ab4dffe2d7cbaf0e4cd08c5524c046149c856f60c34`.
- **Ciel de nuit dans les deux thèmes** : en clair, panneaux, menu et en-tête restent clairs. C'est la seule grande surface sombre admise en thème clair ; le contrôle 1 du §6 s'applique au reste de la page. La petite carte de la Vue d'ensemble garde son fond clair.
- **Planètes** : les mêmes figurines que sur les autres pages. La taille montre les viewers en direct, la place est décorative, et la légende le dit. L'étoile d'un système a un halo et une petite étoile devant son nom.
- **Centre** : une planète repère violette, avec une bulle de chat et un double anneau, à la place du logo Twitch, qui est une marque.
- **Panneaux** : matière des cartes de C. Deux panneaux ne se recouvrent jamais, le dernier ouvert replie l'autre ; une chaîne, un groupe ou un fait marquant se cadre dans la place restée libre.
- **Passage** : un petit personnage jaune va d'une planète à l'autre ; ce n'est ni une personne réelle, ni un nombre.
- **Mouvement** : la rotation lente de la Carte en service est gardée, avec Pause, arrêt au survol et aucune rotation si le système demande moins de mouvement. L'OADS conseille de ne pas tourner en permanence par défaut : gardée dans la 2.15.0, le choix reste à l'utilisateur.

## 5. Encore à définir

| Sujet | Ce qui manque |
|---|---|
| **Thème sombre** | valeurs fixées (§3.14, D22-12). Sélecteur Clair, Sombre, Système en bas du menu, validé à l'écran avec la 2.7.0 (D25-1) ; en production depuis la 2.16.0, sombre au départ (D25-10). Reste en Deep Space : la page d'accueil (`DESIGN.md` Partie II) |
| **Carte** | dessinée et validée en maquette (§4 octies), codée dans l'application (2.15.0) et validée à l'écran (D25-9), centrée en largeur. Restent : la rotation permanente ou non ; la fluidité à 100 chaînes sur un vrai PC (43 images par seconde sans carte graphique) |
| Autres pages | Audiences (§4 bis), Rosters (§4 ter), Par chaîne (§4 quater), Par jeu (§4 quinquies), Chat (§4 sexies), Clip, Réglages, Trafic et Hall of Fame (§4 septies) et la Carte (§4 octies) sont validées d'après C, en maquette, puis à l'écran dans l'application : il ne reste que la page d'accueil à dessiner |
| **Petits textes et petites commandes** | à 1440 × 900, les plus petites légendes de C tombent à 10,1 px (11,5 px à 1672) et les sélecteurs à 28 px de haut (32 px à 1672, 28 px dans une carte), sous la règle historique de 36 à 40 px. **Règle confirmée (V, D22-11)** : aucun texte sous 12 px, et une zone cliquable d'au moins 36 px autour d'un dessin inchangé. Appliquée dans l'application sur la Vue d'ensemble (2.7.0), Audiences (2.8.0), Rosters (2.9.0), Par chaîne (2.10.0), Par jeu (2.11.0), Chat (2.12.0), Clip (2.13.0), Réglages (2.14.0) et la Carte (2.15.0) |
| Focus dans le menu | sur C, le contour du premier élément d'un groupe touche le titre du groupe ; corrigé sur Audiences par un contour intérieur, à reprendre partout |
| Tableaux denses | règle posée (§2, D22-11) et dessinée jusqu'à douze lignes sur Audiences ; restent le tri et les longues listes |
| Séries nombreuses | quatre couleurs au plus, nom au bout du trait : validé sur Chat (§4 sexies). Au-delà (huit chaînes de Trafic), quatre en couleur au choix et les autres en gris violet : validé sur Trafic (§4 septies) |
| États | chargement, erreur, collecteur arrêté, connexion refusée : dessinés sur la Vue d'ensemble dans l'application (2.7.0, D25-1) ; chargement et page sans données repris sur Audiences (2.8.0, D25-2) et sur Rosters (2.9.0, avec l'erreur de lecture et la base pas à jour, D25-3) ; sur Par chaîne (2.10.0, avec aussi chaîne hors ligne, aucune chaîne suivie, une seule journée et échantillon trop petit, D25-4) ; sur Par jeu (2.11.0, avec aussi API Twitch non configurée, aucun viewer actif, aucun changement et moins de deux jeux, D25-5) ; sur Chat (2.12.0, avec aussi tri des messages pas encore disponible, une seule chaîne à comparer et aucune chaîne suivie, D25-6) ; sur Clip (2.13.0, avec aussi clips sans chat pour les comparer, moments tous hors live et moins de trois moments, D25-7) ; sur Réglages (2.14.0, avec aussi mode local, base à relier, connexion en cours, base et API en erreur, limite de 100 chaînes atteinte, retrait et effacement à confirmer, D25-8) ; sur la Carte (2.15.0, avec aussi personne en direct, filtres trop serrés, sélection vide, recommandations et faits marquants vides ou en erreur, D25-9). Baisse d'une valeur : dessinée sur Par jeu (§4 quinquies). Action destructive et champs de saisie : dessinés sur Rosters (§4 ter) et codés avec ses fenêtres (2.9.0), règle commune à écrire |
| Mobile | rien en maquette sous 700 px ; règle gardée : 320 et 390 px lisibles. Menu, en-tête et Vue d'ensemble dans la 2.7.0 (D25-1) ; Audiences dans la 2.8.0 (carte des migrations en colonne, D25-2) ; Rosters dans la 2.9.0 (scène sous le texte, planètes du Comparateur deux par deux, première colonne du tableau fixe, D25-3) ; Par chaîne dans la 2.10.0 (scène sous le texte, tableaux qui défilent dans leur bloc, D25-4) ; Par jeu dans la 2.11.0 (podium sous le texte, ses étiquettes sous les marches, nom du jeu fixe dans les tableaux et la grille, D25-5) ; Chat dans la 2.12.0 (scène sous le texte, nom de la chaîne fixe dans les tableaux, D25-6) ; Clip dans la 2.13.0 (scène sous le texte, pellicule en colonne, nom de la chaîne fixe dans les tableaux, D25-7) ; Réglages dans la 2.14.0 (scène sous le texte, liste sur une colonne, suggestions résumées sous le nom, D25-8) ; la Carte dans la 2.15.0 (commandes nommées sous la carte, faits repliés au départ, fiche courte sous la chaîne choisie, D25-9) |
| Logo | version définitive, monochrome, petit format, icône d'onglet, licence du lettrage |
| Matières | attribution par chaîne ou catégorie non décidée ; pierre stylisée (Stylized Stone) non utilisée dans C |
| Mouvement | C n'a que des transitions courtes ; animations suspendues (OMS, DEC-061 et suivantes) |
| Technique | Vue d'ensemble : 0,52 Mo d'images et de polices dans la page unique (2.7.0) ; Audiences : 0,14 Mo d'images de plus (2.8.0), Rosters : 0,16 Mo (2.9.0), Par chaîne : 0,1 Mo (2.10.0), Par jeu : 0,14 Mo (2.11.0), Chat : 0,17 Mo (2.12.0), Clip : 0,16 Mo (2.13.0), Réglages : 0,18 Mo (2.14.0), Carte : trois images, sans hausse sensible du poids total (2.15.0), polices sous licence OFL (`app/src/assets/fonts/LICENCES.md`). |
| Exports | images de partage : sombre par défaut, choix Sombre ou Clair ; PDF et rapport mensuel : papier blanc (D25-11, dans la 2.18.0). Couleurs : `app/src/lib/jetons.ts` (images), `app/src/lib/rapport-papier.mjs` (rapports) |

## 6. Comparer un écran à C

**Méthode** : mêmes tailles, mêmes données fictives, côte à côte.
1. Capturer l'écran à 1440 × 900, 1920 × 1080 et en panneau de 1100 × 800, puis le poser à côté de C (l'outil « comparer.js » du témoin privé fait les captures et les mesures).
2. Passer les douze contrôles. Verdict par ligne : conforme, écart voulu, écart à corriger.
3. Montrer à l'utilisateur l'image côte à côte et la liste des écarts. **Lui seul valide** ; un contrôle réussi ne vaut pas validation.

| # | Contrôle | Attendu |
|---|---|---|
| 1 | Fond et menu | dégradés du §3.2 (en sombre, §3.14) ; menu plus clair que le fond ; aucune barre sombre |
| 2 | Violet vif | actions, sélections, données, « En direct » seulement ; un bouton principal par zone ; environ 3 à 4 % de la vue sur C |
| 3 | Surfaces | cartes claires et opaques (en sombre, §3.14) ; rayons du §3.4 |
| 4 | Relief | trois niveaux ; les cartes ordinaires ne flottent pas |
| 5 | Texte | deux polices, tailles du §3.3, chiffres tabulaires |
| 6 | Grille | écarts de .65 à .75 rem ; l'essentiel sans défiler à 1440 × 900 ; aucun défilement horizontal |
| 7 | Commandes | hauteurs et états du §3.6 : repos, survol, appui, choisi, focus, désactivé |
| 8 | Données | couleurs du §3.8 ; jour en cours, estimation et donnée absente reconnaissables avec des mots |
| 9 | Sources | Twitch et chat nommés, jamais additionnés ; période écrite |
| 10 | Objets 3D | matières et lumière du §3.12 ; Bean sans visage ; un seul moment illustré ; aucun objet dans un tableau |
| 11 | Lisibilité | contraste d'au moins 4,5:1 mesuré sur le fond réel ; focus visible |
| 12 | Fonctions | mêmes chiffres, mêmes commandes et mêmes libellés que la page en service ; rien de perdu, sauf décision (le filtre Langue, retiré partout en 2.19.0, D26-4) |

Essai du 22/12 : C passe les contrôles 1 à 11 (le 12 se juge contre l'application) ; A échoue au contrôle 1 ; le prototype « Vif » échoue aux contrôles 1, 3 et 5 (fond `#7440D8`, barres `#32167A`, rayons de 12 à 16 px, police Inter).

## 7. Correspondance avec l'OADS

Les sections de l'OADS restent lues telles quelles ; là où elles donnent un candidat (T), C donne la valeur à viser.

| Section | Ce que C fixe | Ce qui change par rapport au candidat |
|---|---|---|
| FND-02 | §3.2 | `#9254E8` n'est plus le violet d'action ; bleu, framboise, jaune et turquoise candidats remplacés, dans leurs rôles, par les teintes du §3.2 |
| FND-03 (F03) | §3.2 | le fond clair n'est plus « désaturé » (`#AAA0C5`) ; menu, cartes, bordures et textes F03 remplacés ; l'orientation « immersif sombre » reste O |
| FND-04 | §3.3 | échelle fixée ; polices confirmées ; licences toujours T |
| FND-05 | §3.10 | direction confirmée ; logo final toujours à faire |
| FND-06 | §3.13 | tailles fixées |
| FND-07, FND-08 | §3.12 | quatre des cinq matières réglées ; attribution par profil toujours T |
| FND-09, FND-10 | §3.11, §3.2 | gabarit et couleurs relevés ; densité et agrégation toujours T |
| OUI-01 | §3.1, §3.4 | base en `rem` proportionnel au lieu de 4 px ; rayons candidats remplacés |
| OUI-02, OUI-05 | §3.6 | états présents dans C ; les autres au §5 |
| OUI-03, OUI-04 | §3.5, §3.7 | règles appliquées ; menu réduit défini |
| OUI-06, ODVS-01 | §3.8 | rendu fixé ; définitions et calculs inchangés (`CALCULS.md`) |
| OUI-09, OUI-10 | §3.9, §3.1 | données absentes et paliers fixés ; chargement et erreurs au §5 |
| OUI-07, OUI-08, ODVS-03, OMS | — | non traités par C |
| OTR | — | catalogue inchangé (0 jeton validé) ; les valeurs de C y entreront par un lot autorisé |
